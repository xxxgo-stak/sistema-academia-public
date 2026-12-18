/**
 * Tipagem da API exposta pelo preload via contextBridge.
 * O frontend acessa tudo atraves de window.api.
 */

interface IpcResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

interface ElectronAPI {
  auth: {
    login: (credentials: { email: string; password: string }) => Promise<IpcResult<{
      authenticated: boolean
      user: { id: string; name: string; email: string; role: string }
    }>>
    logout: () => Promise<IpcResult<{ authenticated: boolean }>>
    check: () => Promise<IpcResult<{
      authenticated: boolean
      user: { id: string; name: string; email: string; role: string } | null
    }>>
  }

  students: {
    list: (filters?: {
      search?: string; status?: string; planId?: string; page?: number; limit?: number
    }) => Promise<IpcResult<{
      students: StudentDTO[]
      total: number; page: number; limit: number; totalPages: number
    }>>
    get: (id: string) => Promise<IpcResult<StudentDTO>>
    create: (data: Record<string, unknown>) => Promise<IpcResult<StudentDTO>>
    update: (data: Record<string, unknown>) => Promise<IpcResult<StudentDTO>>
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>
    toggleStatus: (id: string) => Promise<IpcResult<StudentDTO>>
  }

  plans: {
    list: () => Promise<IpcResult<PlanDTO[]>>
    get: (id: string) => Promise<IpcResult<PlanDTO>>
    create: (data: Record<string, unknown>) => Promise<IpcResult<PlanDTO>>
    update: (data: Record<string, unknown>) => Promise<IpcResult<PlanDTO>>
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>
  }

  payments: {
    list: (filters?: {
      studentId?: string; status?: string; startDate?: string; endDate?: string
      page?: number; limit?: number
    }) => Promise<IpcResult<{
      payments: PaymentDTO[]
      total: number; page: number; limit: number; totalPages: number
    }>>
    get: (id: string) => Promise<IpcResult<PaymentDTO>>
    create: (data: Record<string, unknown>) => Promise<IpcResult<PaymentDTO>>
    update: (data: Record<string, unknown>) => Promise<IpcResult<PaymentDTO>>
    markPaid: (data: { id: string; paymentDate: string; method: string }) => Promise<IpcResult<PaymentDTO>>
  }

  exercises: {
    list: (filters?: { muscleGroup?: string; search?: string }) => Promise<IpcResult<ExerciseDTO[]>>
    get: (id: string) => Promise<IpcResult<ExerciseDTO>>
    create: (data: Record<string, unknown>) => Promise<IpcResult<ExerciseDTO>>
    update: (data: Record<string, unknown>) => Promise<IpcResult<ExerciseDTO>>
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>
  }

  workouts: {
    list: (filters?: { studentId?: string; active?: boolean }) => Promise<IpcResult<WorkoutPlanDTO[]>>
    get: (id: string) => Promise<IpcResult<WorkoutPlanDTO>>
    create: (data: Record<string, unknown>) => Promise<IpcResult<unknown>>
    update: (data: Record<string, unknown>) => Promise<IpcResult<unknown>>
    delete: (id: string) => Promise<IpcResult<{ deleted: boolean }>>
  }

  workoutLogs: {
    create: (data: Record<string, unknown>) => Promise<IpcResult<unknown>>
    list: (filters?: { studentId?: string }) => Promise<IpcResult<WorkoutLogDTO[]>>
  }

  dashboard: {
    stats: () => Promise<IpcResult<DashboardStats>>
  }
}

// DTOs que o frontend recebe do backend
interface StudentDTO {
  id: string; name: string; email: string; phone: string | null; cpf: string
  birthDate: string | null; photoUrl: string | null; status: string
  street: string | null; number: string | null; complement: string | null
  neighborhood: string | null; city: string | null; state: string | null; zipCode: string | null
  planId: string | null; planName: string | null
  planStartDate: string | null; planEndDate: string | null
  createdAt: string; updatedAt: string
}

interface PlanDTO {
  id: string; name: string; type: string; price: number
  durationDays: number; description: string | null; active: boolean
}

interface PaymentDTO {
  id: string; studentId: string; studentName: string; amount: number
  dueDate: string; paymentDate: string | null; status: string
  method: string | null; notes: string | null; createdAt: string
}

interface ExerciseDTO {
  id: string; name: string; muscleGroup: string
  description: string | null; videoUrl: string | null; imageUrl: string | null
}

interface WorkoutPlanDTO {
  id: string; name: string; description: string | null
  studentId: string; studentName: string; createdByName: string
  active: boolean; startDate: string | null; endDate: string | null
  exercises: WorkoutPlanExerciseDTO[]; createdAt: string
}

interface WorkoutPlanExerciseDTO {
  id: string; exerciseId: string; exerciseName: string; muscleGroup: string
  order: number; sets: number; reps: string
  restSeconds: number | null; weight: string | null; notes: string | null
}

interface WorkoutLogDTO {
  id: string; studentId: string; studentName: string
  workoutPlanId: string; workoutPlanName: string
  completedAt: string; durationMin: number | null; notes: string | null
}

interface DashboardStats {
  totalStudents: number; activeStudents: number; inactiveStudents: number
  monthlyRevenue: number; pendingPayments: number
  overduePayments: number; overdueAmount: number
  recentStudents: { id: string; name: string; status: string; createdAt: string }[]
  overdueList: { id: string; studentName: string; amount: number; dueDate: string }[]
  monthlyRevenueChart: { month: string; revenue: number }[]
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
