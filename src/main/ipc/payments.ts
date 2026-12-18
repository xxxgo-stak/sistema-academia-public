import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { decrypt } from '../crypto.service'
import { z } from 'zod'
import type { PaymentDTO, PaymentListDTO } from '../dto/payment.dto'

/**
 * Handlers IPC para controle financeiro.
 * Os valores monetarios nao sao criptografados (precisam ser consultados para relatorios),
 * mas o nome do aluno associado e descriptografado antes de enviar ao frontend.
 */

const listFiltersSchema = z.object({
  studentId: z.string().optional(),
  status: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.number().min(1).optional().default(1),
  limit: z.number().min(1).max(100).optional().default(20)
}).optional()

const createPaymentSchema = z.object({
  studentId: z.string().min(1, 'Aluno obrigatorio'),
  amount: z.number().positive('Valor deve ser positivo'),
  dueDate: z.string().min(1, 'Data de vencimento obrigatoria'),
  method: z.string().optional(),
  notes: z.string().optional()
})

const updatePaymentSchema = createPaymentSchema.extend({
  id: z.string().min(1),
  status: z.string().optional(),
  paymentDate: z.string().optional()
})

const markPaidSchema = z.object({
  id: z.string().min(1),
  paymentDate: z.string().min(1),
  method: z.string().min(1)
})

const idSchema = z.object({ id: z.string().min(1) })

/**
 * Converte registro do banco para DTO seguro.
 * Descriptografa o nome do aluno associado.
 */
function toPaymentDTO(
  payment: Record<string, unknown>,
  studentName: string
): PaymentDTO {
  return {
    id: payment.id as string,
    studentId: payment.studentId as string,
    studentName,
    amount: payment.amount as number,
    dueDate: payment.dueDate as string,
    paymentDate: (payment.paymentDate as string) || null,
    status: payment.status as string,
    method: (payment.method as string) || null,
    notes: (payment.notes as string) || null,
    createdAt: (payment.createdAt as Date)?.toISOString?.() || String(payment.createdAt)
  }
}

export function registerPaymentHandlers(): void {
  // Listar pagamentos com filtros
  registerSecureHandler<typeof listFiltersSchema._type, PaymentListDTO>(
    'payments:list',
    async (filters) => {
      const prisma = getPrisma()
      const page = filters?.page || 1
      const limit = filters?.limit || 20
      const skip = (page - 1) * limit

      const where: Record<string, unknown> = {}
      if (filters?.studentId) where.studentId = filters.studentId
      if (filters?.status) where.status = filters.status

      // Detectar pagamentos vencidos automaticamente
      const today = new Date().toISOString().split('T')[0]
      await prisma.payment.updateMany({
        where: {
          status: 'PENDING',
          dueDate: { lt: today }
        },
        data: { status: 'OVERDUE' }
      })

      const [payments, total] = await Promise.all([
        prisma.payment.findMany({
          where,
          include: { student: true },
          skip,
          take: limit,
          orderBy: { dueDate: 'desc' }
        }),
        prisma.payment.count({ where })
      ])

      const dtos = payments.map((p) => {
        const studentName = decrypt(p.student.name)
        return toPaymentDTO(p as unknown as Record<string, unknown>, studentName)
      })

      return {
        payments: dtos,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    },
    listFiltersSchema
  )

  // Buscar pagamento por ID
  registerSecureHandler(
    'payments:get',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      const payment = await prisma.payment.findUnique({
        where: { id: data.id },
        include: { student: true }
      })

      if (!payment) throw new Error('Pagamento nao encontrado')

      const studentName = decrypt(payment.student.name)
      return toPaymentDTO(payment as unknown as Record<string, unknown>, studentName)
    },
    idSchema
  )

  // Registrar novo pagamento
  registerSecureHandler(
    'payments:create',
    async (data: z.infer<typeof createPaymentSchema>) => {
      const prisma = getPrisma()

      const payment = await prisma.payment.create({
        data: {
          studentId: data.studentId,
          amount: data.amount,
          dueDate: data.dueDate,
          method: data.method,
          notes: data.notes,
          status: 'PENDING'
        },
        include: { student: true }
      })

      const studentName = decrypt(payment.student.name)
      return toPaymentDTO(payment as unknown as Record<string, unknown>, studentName)
    },
    createPaymentSchema
  )

  // Atualizar pagamento
  registerSecureHandler(
    'payments:update',
    async (data: z.infer<typeof updatePaymentSchema>) => {
      const prisma = getPrisma()
      const { id, studentId, ...updateData } = data

      const payment = await prisma.payment.update({
        where: { id },
        data: updateData,
        include: { student: true }
      })

      const studentName = decrypt(payment.student.name)
      return toPaymentDTO(payment as unknown as Record<string, unknown>, studentName)
    },
    updatePaymentSchema
  )

  // Marcar pagamento como pago
  registerSecureHandler(
    'payments:mark-paid',
    async (data: z.infer<typeof markPaidSchema>) => {
      const prisma = getPrisma()

      const payment = await prisma.payment.update({
        where: { id: data.id },
        data: {
          status: 'PAID',
          paymentDate: data.paymentDate,
          method: data.method
        },
        include: { student: true }
      })

      const studentName = decrypt(payment.student.name)
      return toPaymentDTO(payment as unknown as Record<string, unknown>, studentName)
    },
    markPaidSchema
  )
}
