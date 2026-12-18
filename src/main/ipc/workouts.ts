import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { decrypt } from '../crypto.service'
import { z } from 'zod'
import type { WorkoutPlanDTO, WorkoutLogDTO } from '../dto/exercise.dto'

/**
 * Handlers IPC para fichas de treino e registro de treinos realizados.
 * Os nomes dos alunos sao descriptografados antes de enviar ao frontend.
 */

const listFiltersSchema = z.object({
  studentId: z.string().optional(),
  active: z.boolean().optional()
}).optional()

const exerciseItemSchema = z.object({
  exerciseId: z.string().min(1),
  order: z.number().int().min(0),
  sets: z.number().int().positive(),
  reps: z.string().min(1),
  restSeconds: z.number().int().optional(),
  weight: z.string().optional(),
  notes: z.string().optional()
})

const createWorkoutSchema = z.object({
  name: z.string().min(2, 'Nome da ficha obrigatorio'),
  description: z.string().optional(),
  studentId: z.string().min(1, 'Aluno obrigatorio'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  exercises: z.array(exerciseItemSchema).min(1, 'Adicione ao menos um exercicio')
})

const updateWorkoutSchema = createWorkoutSchema.extend({
  id: z.string().min(1)
})

const idSchema = z.object({ id: z.string().min(1) })

const createLogSchema = z.object({
  studentId: z.string().min(1),
  workoutPlanId: z.string().min(1),
  durationMin: z.number().int().optional(),
  notes: z.string().optional()
})

const logListFiltersSchema = z.object({
  studentId: z.string().optional()
}).optional()

export function registerWorkoutHandlers(): void {
  // Listar fichas de treino
  registerSecureHandler(
    'workouts:list',
    async (filters) => {
      const prisma = getPrisma()
      const where: Record<string, unknown> = {}

      if (filters?.studentId) where.studentId = filters.studentId
      if (filters?.active !== undefined) where.active = filters.active

      const workouts = await prisma.workoutPlan.findMany({
        where,
        include: {
          student: true,
          createdBy: true,
          exercises: {
            include: { exercise: true },
            orderBy: { order: 'asc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      return workouts.map((w): WorkoutPlanDTO => ({
        id: w.id,
        name: w.name,
        description: w.description,
        studentId: w.studentId,
        studentName: decrypt(w.student.name),
        createdByName: decrypt(w.createdBy.name),
        active: w.active,
        startDate: w.startDate,
        endDate: w.endDate,
        exercises: w.exercises.map((e) => ({
          id: e.id,
          exerciseId: e.exerciseId,
          exerciseName: e.exercise.name,
          muscleGroup: e.exercise.muscleGroup,
          order: e.order,
          sets: e.sets,
          reps: e.reps,
          restSeconds: e.restSeconds,
          weight: e.weight,
          notes: e.notes
        })),
        createdAt: w.createdAt.toISOString()
      }))
    },
    listFiltersSchema
  )

  // Buscar ficha por ID
  registerSecureHandler(
    'workouts:get',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      const workout = await prisma.workoutPlan.findUnique({
        where: { id: data.id },
        include: {
          student: true,
          createdBy: true,
          exercises: {
            include: { exercise: true },
            orderBy: { order: 'asc' }
          }
        }
      })

      if (!workout) throw new Error('Ficha de treino nao encontrada')

      const dto: WorkoutPlanDTO = {
        id: workout.id,
        name: workout.name,
        description: workout.description,
        studentId: workout.studentId,
        studentName: decrypt(workout.student.name),
        createdByName: decrypt(workout.createdBy.name),
        active: workout.active,
        startDate: workout.startDate,
        endDate: workout.endDate,
        exercises: workout.exercises.map((e) => ({
          id: e.id,
          exerciseId: e.exerciseId,
          exerciseName: e.exercise.name,
          muscleGroup: e.exercise.muscleGroup,
          order: e.order,
          sets: e.sets,
          reps: e.reps,
          restSeconds: e.restSeconds,
          weight: e.weight,
          notes: e.notes
        })),
        createdAt: workout.createdAt.toISOString()
      }

      return dto
    },
    idSchema
  )

  // Criar ficha de treino com exercicios
  registerSecureHandler(
    'workouts:create',
    async (data: z.infer<typeof createWorkoutSchema>, session) => {
      const prisma = getPrisma()

      const workout = await prisma.workoutPlan.create({
        data: {
          name: data.name,
          description: data.description,
          studentId: data.studentId,
          createdById: session.userId,
          startDate: data.startDate,
          endDate: data.endDate,
          exercises: {
            create: data.exercises.map((e) => ({
              exerciseId: e.exerciseId,
              order: e.order,
              sets: e.sets,
              reps: e.reps,
              restSeconds: e.restSeconds,
              weight: e.weight,
              notes: e.notes
            }))
          }
        },
        include: {
          student: true,
          createdBy: true,
          exercises: {
            include: { exercise: true },
            orderBy: { order: 'asc' }
          }
        }
      })

      return {
        id: workout.id,
        name: workout.name,
        studentName: decrypt(workout.student.name),
        createdAt: workout.createdAt.toISOString()
      }
    },
    createWorkoutSchema
  )

  // Atualizar ficha de treino
  registerSecureHandler(
    'workouts:update',
    async (data: z.infer<typeof updateWorkoutSchema>) => {
      const prisma = getPrisma()
      const { id, exercises, ...updateData } = data

      // Remover exercicios antigos e criar os novos
      await prisma.workoutPlanExercise.deleteMany({ where: { workoutPlanId: id } })

      const workout = await prisma.workoutPlan.update({
        where: { id },
        data: {
          ...updateData,
          exercises: {
            create: exercises.map((e) => ({
              exerciseId: e.exerciseId,
              order: e.order,
              sets: e.sets,
              reps: e.reps,
              restSeconds: e.restSeconds,
              weight: e.weight,
              notes: e.notes
            }))
          }
        },
        include: {
          student: true,
          createdBy: true,
          exercises: {
            include: { exercise: true },
            orderBy: { order: 'asc' }
          }
        }
      })

      return {
        id: workout.id,
        name: workout.name,
        studentName: decrypt(workout.student.name)
      }
    },
    updateWorkoutSchema
  )

  // Excluir ficha de treino
  registerSecureHandler(
    'workouts:delete',
    async (data: { id: string }) => {
      const prisma = getPrisma()
      await prisma.workoutPlan.delete({ where: { id: data.id } })
      return { deleted: true }
    },
    idSchema
  )

  // Registrar treino realizado
  registerSecureHandler(
    'workout-logs:create',
    async (data: z.infer<typeof createLogSchema>) => {
      const prisma = getPrisma()

      const log = await prisma.workoutLog.create({
        data: {
          studentId: data.studentId,
          workoutPlanId: data.workoutPlanId,
          durationMin: data.durationMin,
          notes: data.notes
        },
        include: {
          student: true,
          workoutPlan: true
        }
      })

      return {
        id: log.id,
        studentName: decrypt(log.student.name),
        workoutPlanName: log.workoutPlan.name,
        completedAt: log.completedAt.toISOString()
      } as WorkoutLogDTO
    },
    createLogSchema
  )

  // Listar historico de treinos
  registerSecureHandler(
    'workout-logs:list',
    async (filters) => {
      const prisma = getPrisma()
      const where: Record<string, unknown> = {}

      if (filters?.studentId) where.studentId = filters.studentId

      const logs = await prisma.workoutLog.findMany({
        where,
        include: {
          student: true,
          workoutPlan: true
        },
        orderBy: { completedAt: 'desc' },
        take: 50
      })

      return logs.map((l): WorkoutLogDTO => ({
        id: l.id,
        studentId: l.studentId,
        studentName: decrypt(l.student.name),
        workoutPlanId: l.workoutPlanId,
        workoutPlanName: l.workoutPlan.name,
        completedAt: l.completedAt.toISOString(),
        durationMin: l.durationMin,
        notes: l.notes
      }))
    },
    logListFiltersSchema
  )
}
