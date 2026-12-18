import { contextBridge, ipcRenderer } from 'electron'

/**
 * Preload - Ponte de seguranca entre o frontend e o backend.
 *
 * Este arquivo e o UNICO ponto de comunicacao entre o renderer (frontend)
 * e o main process (backend). Ele expoe apenas funcoes nomeadas e especificas
 * atraves do contextBridge.
 *
 * Regras de seguranca aplicadas aqui:
 * - NAO expoe o ipcRenderer diretamente (evita que o frontend chame qualquer canal)
 * - Cada funcao corresponde a um canal IPC pre-definido na whitelist
 * - O frontend acessa tudo via window.api (ex: window.api.students.list())
 * - Nenhuma API do Node.js ou Electron e exposta ao frontend
 */

// Funcao auxiliar que encapsula a chamada IPC de forma segura
function invoke<T>(channel: string, data?: unknown): Promise<T> {
  return ipcRenderer.invoke(channel, data)
}

// API exposta ao frontend via window.api
const api = {
  // Autenticacao
  auth: {
    login: (credentials: { email: string; password: string }) =>
      invoke('auth:login', credentials),
    logout: () => invoke('auth:logout'),
    check: () => invoke('auth:check')
  },

  // Gestao de alunos
  students: {
    list: (filters?: { search?: string; status?: string; planId?: string; page?: number; limit?: number }) =>
      invoke('students:list', filters),
    get: (id: string) => invoke('students:get', { id }),
    create: (data: Record<string, unknown>) => invoke('students:create', data),
    update: (data: Record<string, unknown>) => invoke('students:update', data),
    delete: (id: string) => invoke('students:delete', { id }),
    toggleStatus: (id: string) => invoke('students:toggle-status', { id })
  },

  // Gestao de planos
  plans: {
    list: () => invoke('plans:list'),
    get: (id: string) => invoke('plans:get', { id }),
    create: (data: Record<string, unknown>) => invoke('plans:create', data),
    update: (data: Record<string, unknown>) => invoke('plans:update', data),
    delete: (id: string) => invoke('plans:delete', { id })
  },

  // Controle financeiro
  payments: {
    list: (filters?: { studentId?: string; status?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) =>
      invoke('payments:list', filters),
    get: (id: string) => invoke('payments:get', { id }),
    create: (data: Record<string, unknown>) => invoke('payments:create', data),
    update: (data: Record<string, unknown>) => invoke('payments:update', data),
    markPaid: (data: { id: string; paymentDate: string; method: string }) =>
      invoke('payments:mark-paid', data)
  },

  // Catalogo de exercicios
  exercises: {
    list: (filters?: { muscleGroup?: string; search?: string }) =>
      invoke('exercises:list', filters),
    get: (id: string) => invoke('exercises:get', { id }),
    create: (data: Record<string, unknown>) => invoke('exercises:create', data),
    update: (data: Record<string, unknown>) => invoke('exercises:update', data),
    delete: (id: string) => invoke('exercises:delete', { id })
  },

  // Fichas de treino
  workouts: {
    list: (filters?: { studentId?: string; active?: boolean }) =>
      invoke('workouts:list', filters),
    get: (id: string) => invoke('workouts:get', { id }),
    create: (data: Record<string, unknown>) => invoke('workouts:create', data),
    update: (data: Record<string, unknown>) => invoke('workouts:update', data),
    delete: (id: string) => invoke('workouts:delete', { id })
  },

  // Registro de treinos realizados
  workoutLogs: {
    create: (data: Record<string, unknown>) => invoke('workout-logs:create', data),
    list: (filters?: { studentId?: string }) => invoke('workout-logs:list', filters)
  },

  // Dashboard
  dashboard: {
    stats: () => invoke('dashboard:stats')
  }
}

// Expor a API ao frontend de forma segura
// O frontend acessa via window.api.students.list(), etc.
contextBridge.exposeInMainWorld('api', api)
