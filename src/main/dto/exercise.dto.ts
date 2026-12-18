/**
 * Data Transfer Objects para exercicios e fichas de treino.
 */

export interface ExerciseDTO {
  id: string
  name: string
  muscleGroup: string
  description: string | null
  videoUrl: string | null
  imageUrl: string | null
}

export interface WorkoutPlanDTO {
  id: string
  name: string
  description: string | null
  studentId: string
  studentName: string
  createdByName: string
  active: boolean
  startDate: string | null
  endDate: string | null
  exercises: WorkoutPlanExerciseDTO[]
  createdAt: string
}

export interface WorkoutPlanExerciseDTO {
  id: string
  exerciseId: string
  exerciseName: string
  muscleGroup: string
  order: number
  sets: number
  reps: string
  restSeconds: number | null
  weight: string | null
  notes: string | null
}

export interface WorkoutLogDTO {
  id: string
  studentId: string
  studentName: string
  workoutPlanId: string
  workoutPlanName: string
  completedAt: string
  durationMin: number | null
  notes: string | null
}
