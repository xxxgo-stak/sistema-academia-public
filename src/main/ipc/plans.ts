import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { z } from 'zod'

/**
 * Handlers IPC para gestao de planos da academia.
 * Planos nao contem dados pessoais, entao nao precisam de criptografia.
 */

const createPlanSchema = z.object({
  name: z.string().min(2, 'Nome do plano obrigatorio'),
  type: z.enum(['MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL']),
  price: z.number().positive('Preco deve ser positivo'),
  durationDays: z.number().int().positive('Duracao deve ser positiva'),
  description: z.string().optional()
})

const updatePlanSchema = createPlanSchema.extend({
  id: z.string().min(1),
  active: z.boolean().optional()
})

const idSchema = z.object({ id: z.string().min(1) })

export function registerPlanHandlers(): void {
  // Listar todos os planos ativos
  registerSecureHandler('plans:list', async () => {
    const prisma = getPrisma()
    const plans = await prisma.plan.findMany({
      where: { active: true },
      orderBy: { price: 'asc' }
    })

    return plans.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      price: p.price,
      durationDays: p.durationDays,
      description: p.description,
      active: p.active
    }))
  })

  // Buscar plano por ID
  registerSecureHandler(
    'plans:get',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      const plan = await prisma.plan.findUnique({ where: { id: data.id } })
      if (!plan) throw new Error('Plano nao encontrado')
      return plan
    },
    idSchema
  )

  // Criar novo plano
  registerSecureHandler(
    'plans:create',
    async (data: z.infer<typeof createPlanSchema>) => {
      const prisma = getPrisma()
      return prisma.plan.create({ data })
    },
    createPlanSchema
  )

  // Atualizar plano
  registerSecureHandler(
    'plans:update',
    async (data: z.infer<typeof updatePlanSchema>) => {
      const prisma = getPrisma()
      const { id, ...updateData } = data
      return prisma.plan.update({ where: { id }, data: updateData })
    },
    updatePlanSchema
  )

  // Desativar plano (soft delete)
  registerSecureHandler(
    'plans:delete',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      await prisma.plan.update({ where: { id: data.id }, data: { active: false } })
      return { deleted: true }
    },
    idSchema
  )
}
