import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { validateSession } from './auth.service'
import { type ZodSchema } from 'zod'

/**
 * Middleware de seguranca para canais IPC.
 *
 * Toda comunicacao entre o frontend e o backend passa por este middleware,
 * que aplica tres camadas de validacao antes de executar qualquer operacao:
 *
 * 1. Autenticacao: verifica se o usuario tem uma sessao JWT valida
 * 2. Validacao: verifica se os dados enviados estao no formato correto (Zod)
 * 3. Execucao: chama o handler da operacao e retorna o resultado
 *
 * Se qualquer validacao falhar, a operacao e rejeitada com uma mensagem de erro.
 */

// Lista de canais que nao precisam de autenticacao (apenas login)
const PUBLIC_CHANNELS = ['auth:login', 'auth:check']

// Controle de rate limiting para proteger contra chamadas excessivas
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT_MAX = 100 // Maximo de chamadas por janela de tempo
const RATE_LIMIT_WINDOW = 60000 // Janela de 1 minuto em milissegundos

/**
 * Verifica se uma chamada esta dentro do limite de requisicoes.
 * Protege o backend contra floods de chamadas do frontend.
 */
function checkRateLimit(channel: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(channel)

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(channel, { count: 1, resetTime: now + RATE_LIMIT_WINDOW })
    return true
  }

  entry.count++
  return entry.count <= RATE_LIMIT_MAX
}

/**
 * Resultado padronizado de uma operacao IPC.
 * O frontend sempre recebe este formato, facilitando o tratamento de erros.
 */
interface IpcResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

/**
 * Registra um handler IPC protegido com middleware de seguranca.
 *
 * @param channel - Nome do canal IPC (ex: 'students:list')
 * @param handler - Funcao que executa a operacao
 * @param schema - Schema Zod opcional para validar os dados de entrada
 */
export function registerSecureHandler<TInput = unknown, TOutput = unknown>(
  channel: string,
  handler: (data: TInput, session: { userId: string; role: string }) => Promise<TOutput>,
  schema?: ZodSchema<TInput>
): void {
  ipcMain.handle(channel, async (_event: IpcMainInvokeEvent, rawData?: unknown): Promise<IpcResult<TOutput>> => {
    try {
      // Etapa 1: Rate limiting - protege contra chamadas excessivas
      if (!checkRateLimit(channel)) {
        return {
          success: false,
          error: 'Muitas requisicoes. Aguarde um momento antes de tentar novamente.'
        }
      }

      // Etapa 2: Autenticacao - verifica se o usuario esta logado
      const isPublicChannel = PUBLIC_CHANNELS.includes(channel)
      let session = { userId: '', role: '' }

      if (!isPublicChannel) {
        const validSession = validateSession()
        if (!validSession) {
          return {
            success: false,
            error: 'Sessao expirada. Faca login novamente.'
          }
        }
        session = validSession
      }

      // Etapa 3: Validacao - verifica se os dados estao no formato correto
      let validatedData = rawData as TInput
      if (schema && rawData !== undefined) {
        const parseResult = schema.safeParse(rawData)
        if (!parseResult.success) {
          const errors = parseResult.error.errors.map((e) => e.message).join(', ')
          return {
            success: false,
            error: `Dados invalidos: ${errors}`
          }
        }
        validatedData = parseResult.data
      }

      // Etapa 4: Executar a operacao no backend
      const result = await handler(validatedData, session)

      return {
        success: true,
        data: result
      }
    } catch (error) {
      // Log do erro no backend (nunca expor detalhes internos ao frontend)
      console.error(`Erro no canal ${channel}:`, error)

      return {
        success: false,
        error: 'Ocorreu um erro interno. Tente novamente.'
      }
    }
  })
}

/**
 * Whitelist de canais IPC permitidos.
 * Qualquer canal nao listado aqui sera rejeitado automaticamente.
 */
export const ALLOWED_CHANNELS = [
  'auth:login',
  'auth:logout',
  'auth:check',
  'students:list',
  'students:get',
  'students:create',
  'students:update',
  'students:delete',
  'students:toggle-status',
  'plans:list',
  'plans:get',
  'plans:create',
  'plans:update',
  'plans:delete',
  'payments:list',
  'payments:get',
  'payments:create',
  'payments:update',
  'payments:mark-paid',
  'exercises:list',
  'exercises:get',
  'exercises:create',
  'exercises:update',
  'exercises:delete',
  'workouts:list',
  'workouts:get',
  'workouts:create',
  'workouts:update',
  'workouts:delete',
  'workout-logs:create',
  'workout-logs:list',
  'dashboard:stats'
] as const

export type AllowedChannel = (typeof ALLOWED_CHANNELS)[number]
