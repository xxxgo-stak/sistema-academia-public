import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { encryptFields, decryptFields, STUDENT_ENCRYPTED_FIELDS } from '../crypto.service'
import { z } from 'zod'
import type { StudentDTO, StudentListDTO } from '../dto/student.dto'

/**
 * Handlers IPC para gestao de alunos.
 *
 * Fluxo de seguranca aplicado em cada operacao:
 * 1. Middleware valida JWT e schema Zod
 * 2. Dados pessoais sao criptografados antes de ir para o banco (create/update)
 * 3. Dados pessoais sao descriptografados ao sair do banco (list/get)
 * 4. Resposta e filtrada para DTO antes de ir para o frontend
 */

// Schemas de validacao
const listFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  planId: z.string().optional(),
  page: z.number().min(1).optional().default(1),
  limit: z.number().min(1).max(100).optional().default(20)
}).optional()

const createStudentSchema = z.object({
  name: z.string().min(2, 'Nome deve ter no minimo 2 caracteres'),
  email: z.string().email('Email invalido'),
  phone: z.string().optional(),
  cpf: z.string().min(11, 'CPF invalido'),
  birthDate: z.string().optional(),
  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  planId: z.string().optional(),
  planStartDate: z.string().optional(),
  planEndDate: z.string().optional()
})

const updateStudentSchema = createStudentSchema.extend({
  id: z.string().min(1, 'ID obrigatorio')
})

const idSchema = z.object({
  id: z.string().min(1, 'ID obrigatorio')
})

/**
 * Converte um registro do banco para o formato DTO seguro para o frontend.
 * Descriptografa dados pessoais e remove campos internos.
 */
function toStudentDTO(student: Record<string, unknown>, planName?: string): StudentDTO {
  // Descriptografar campos pessoais
  const decrypted = decryptFields(student as Record<string, unknown>, STUDENT_ENCRYPTED_FIELDS)

  return {
    id: decrypted.id as string,
    name: decrypted.name as string,
    email: decrypted.email as string,
    phone: (decrypted.phone as string) || null,
    cpf: decrypted.cpf as string,
    birthDate: (decrypted.birthDate as string) || null,
    photoUrl: (decrypted.photoUrl as string) || null,
    status: decrypted.status as string,
    street: (decrypted.street as string) || null,
    number: (decrypted.number as string) || null,
    complement: (decrypted.complement as string) || null,
    neighborhood: (decrypted.neighborhood as string) || null,
    city: (decrypted.city as string) || null,
    state: (decrypted.state as string) || null,
    zipCode: (decrypted.zipCode as string) || null,
    planId: (decrypted.planId as string) || null,
    planName: planName || null,
    planStartDate: (decrypted.planStartDate as string) || null,
    planEndDate: (decrypted.planEndDate as string) || null,
    createdAt: (decrypted.createdAt as Date)?.toISOString?.() || String(decrypted.createdAt),
    updatedAt: (decrypted.updatedAt as Date)?.toISOString?.() || String(decrypted.updatedAt)
  }
}

export function registerStudentHandlers(): void {
  // Listar alunos com busca, filtros e paginacao
  registerSecureHandler<typeof listFiltersSchema._type, StudentListDTO>(
    'students:list',
    async (filters) => {
      const prisma = getPrisma()
      const page = filters?.page || 1
      const limit = filters?.limit || 20
      const skip = (page - 1) * limit

      // Buscar alunos com plano associado
      const where: Record<string, unknown> = {}
      if (filters?.status) {
        where.status = filters.status
      }
      if (filters?.planId) {
        where.planId = filters.planId
      }

      const [students, total] = await Promise.all([
        prisma.student.findMany({
          where,
          include: { plan: true },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        prisma.student.count({ where })
      ])

      // Descriptografar e converter para DTO
      let dtos = students.map((s) =>
        toStudentDTO(s as unknown as Record<string, unknown>, s.plan?.name)
      )

      // Filtro de busca no backend (busca no texto descriptografado)
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase()
        dtos = dtos.filter(
          (s) =>
            s.name.toLowerCase().includes(searchLower) ||
            s.cpf.includes(filters.search!) ||
            s.email.toLowerCase().includes(searchLower)
        )
      }

      return {
        students: dtos,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    },
    listFiltersSchema
  )

  // Buscar um aluno por ID
  registerSecureHandler(
    'students:get',
    async (data: { id: string }) => {
      const prisma = getPrisma()

      const student = await prisma.student.findUnique({
        where: { id: data.id },
        include: { plan: true }
      })

      if (!student) {
        throw new Error('Aluno nao encontrado')
      }

      return toStudentDTO(student as unknown as Record<string, unknown>, student.plan?.name)
    },
    idSchema
  )

  // Criar novo aluno (dados pessoais sao criptografados antes de salvar)
  registerSecureHandler(
    'students:create',
    async (data: z.infer<typeof createStudentSchema>) => {
      const prisma = getPrisma()

      // Criptografar dados pessoais antes de salvar no banco
      const encrypted = encryptFields(data as Record<string, unknown>, STUDENT_ENCRYPTED_FIELDS)

      const student = await prisma.student.create({
        data: encrypted as Record<string, string>,
        include: { plan: true }
      })

      return toStudentDTO(student as unknown as Record<string, unknown>, student.plan?.name)
    },
    createStudentSchema
  )

  // Atualizar aluno existente
  registerSecureHandler(
    'students:update',
    async (data: z.infer<typeof updateStudentSchema>) => {
      const prisma = getPrisma()
      const { id, ...updateData } = data

      // Criptografar dados pessoais atualizados
      const encrypted = encryptFields(updateData as Record<string, unknown>, STUDENT_ENCRYPTED_FIELDS)

      const student = await prisma.student.update({
        where: { id },
        data: encrypted as Record<string, string>,
        include: { plan: true }
      })

      return toStudentDTO(student as unknown as Record<string, unknown>, student.plan?.name)
    },
    updateStudentSchema
  )

  // Excluir aluno
  registerSecureHandler(
    'students:delete',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      await prisma.student.delete({ where: { id: data.id } })
      return { deleted: true }
    },
    idSchema
  )

  // Alternar status ativo/inativo do aluno
  registerSecureHandler(
    'students:toggle-status',
    async (data: { id: string }) => {
      const prisma = getPrisma()

      const student = await prisma.student.findUnique({ where: { id: data.id } })
      if (!student) {
        throw new Error('Aluno nao encontrado')
      }

      const newStatus = student.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      const updated = await prisma.student.update({
        where: { id: data.id },
        data: { status: newStatus },
        include: { plan: true }
      })

      return toStudentDTO(updated as unknown as Record<string, unknown>, updated.plan?.name)
    },
    idSchema
  )
}
