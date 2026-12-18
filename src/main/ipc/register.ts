import { initializeAuthService } from '../auth.service'
import { initializeCryptoKey } from '../crypto.service'
import { registerAuthHandlers } from './auth'
import { registerStudentHandlers } from './students'
import { registerPlanHandlers } from './plans'
import { registerPaymentHandlers } from './payments'
import { registerExerciseHandlers } from './exercises'
import { registerWorkoutHandlers } from './workouts'
import { registerDashboardHandlers } from './dashboard'

/**
 * Registro central de todos os handlers IPC.
 *
 * Esta funcao e chamada uma unica vez quando o app inicia.
 * Antes de registrar os handlers, inicializa os servicos de seguranca
 * (chave de criptografia e servico de autenticacao JWT).
 */
export function registerAllIpcHandlers(): void {
  // Inicializar servicos de seguranca primeiro
  initializeCryptoKey()
  initializeAuthService()

  // Registrar handlers de cada modulo
  registerAuthHandlers()
  registerStudentHandlers()
  registerPlanHandlers()
  registerPaymentHandlers()
  registerExerciseHandlers()
  registerWorkoutHandlers()
  registerDashboardHandlers()

  console.log('Todos os canais IPC registrados com sucesso')
}
