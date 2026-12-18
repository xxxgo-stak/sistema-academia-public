import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { z } from 'zod'
import type { ExerciseDTO } from '../dto/exercise.dto'

/**
 * Handlers IPC para o catalogo de exercicios.
 * Exercicios nao contem dados pessoais, entao nao precisam de criptografia.
 */

const listFiltersSchema = z.object({
  muscleGroup: z.string().optional(),
  search: z.string().optional()
}).optional()

const createExerciseSchema = z.object({
  name: z.string().min(2, 'Nome do exercicio obrigatorio'),
  muscleGroup: z.string().min(1, 'Grupo muscular obrigatorio'),
  description: z.string().optional(),
  videoUrl: z.string().url('URL invalida').optional().or(z.literal('')),
  imageUrl: z.string().url('URL invalida').optional().or(z.literal(''))
})

const updateExerciseSchema = createExerciseSchema.extend({
  id: z.string().min(1)
})

const idSchema = z.object({ id: z.string().min(1) })

function toExerciseDTO(exercise: Record<string, unknown>): ExerciseDTO {
  return {
    id: exercise.id as string,
    name: exercise.name as string,
    muscleGroup: exercise.muscleGroup as string,
    description: (exercise.description as string) || null,
    videoUrl: (exercise.videoUrl as string) || null,
    imageUrl: (exercise.imageUrl as string) || null
  }
}

export function registerExerciseHandlers(): void {
  // Listar exercicios com filtro por grupo muscular
  registerSecureHandler(
    'exercises:list',
    async (filters) => {
      const prisma = getPrisma()
      const where: Record<string, unknown> = {}

      if (filters?.muscleGroup) where.muscleGroup = filters.muscleGroup

      let exercises = await prisma.exercise.findMany({
        where,
        orderBy: { name: 'asc' }
      })

      // Filtro de busca por nome
      if (filters?.search) {
        const searchLower = filters.search.toLowerCase()
        exercises = exercises.filter((e) => e.name.toLowerCase().includes(searchLower))
      }

      return exercises.map((e) => toExerciseDTO(e as unknown as Record<string, unknown>))
    },
    listFiltersSchema
  )

  // Buscar exercicio por ID
  registerSecureHandler(
    'exercises:get',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      const exercise = await prisma.exercise.findUnique({ where: { id: data.id } })
      if (!exercise) throw new Error('Exercicio nao encontrado')
      return toExerciseDTO(exercise as unknown as Record<string, unknown>)
    },
    idSchema
  )

  // Criar exercicio
  registerSecureHandler(
    'exercises:create',
    async (data: z.infer<typeof createExerciseSchema>) => {
      const prisma = getPrisma()
      const exercise = await prisma.exercise.create({
        data: {
          name: data.name,
          muscleGroup: data.muscleGroup,
          description: data.description || null,
          videoUrl: data.videoUrl || null,
          imageUrl: data.imageUrl || null
        }
      })
      return toExerciseDTO(exercise as unknown as Record<string, unknown>)
    },
    createExerciseSchema
  )

  // Atualizar exercicio
  registerSecureHandler(
    'exercises:update',
    async (data: z.infer<typeof updateExerciseSchema>) => {
      const prisma = getPrisma()
      const { id, ...updateData } = data
      const exercise = await prisma.exercise.update({
        where: { id },
        data: {
          ...updateData,
          videoUrl: updateData.videoUrl || null,
          imageUrl: updateData.imageUrl || null
        }
      })
      return toExerciseDTO(exercise as unknown as Record<string, unknown>)
    },
    updateExerciseSchema
  )

  // Excluir exercicio
  registerSecureHandler(
    'exercises:delete',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      await prisma.exercise.delete({ where: { id: data.id } })
      return { deleted: true }
    },
    idSchema
  )
}
