import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'crypto'
import { safeStorage } from 'electron'

/**
 * Servico de autenticacao com JWT.
 *
 * O fluxo de autenticacao funciona assim:
 * 1. Usuario envia email + senha pelo frontend
 * 2. Backend valida a senha contra o hash bcrypt no banco
 * 3. Se valido, gera um token JWT assinado com chave secreta
 * 4. Token fica armazenado APENAS no main process (backend)
 * 5. Frontend recebe apenas confirmacao de sucesso + dados publicos
 * 6. Toda chamada IPC subsequente valida o token antes de executar
 *
 * O token NUNCA vai para o frontend. O frontend nao armazena nada sensivel.
 */

// Chave secreta para assinar os tokens JWT
let jwtSecret: string | null = null

// Token da sessao atual (armazenado apenas no main process)
let currentToken: string | null = null

// Dados do usuario logado na sessao atual
let currentUser: { id: string; name: string; email: string; role: string } | null = null

// Tempo de expiracao do token: 8 horas
const TOKEN_EXPIRATION = '8h'

// Custo do bcrypt para hash de senhas (quanto maior, mais seguro e mais lento)
const BCRYPT_SALT_ROUNDS = 12

/**
 * Inicializa a chave secreta do JWT.
 * A chave e gerada aleatoriamente e protegida pelo OS.
 */
export function initializeAuthService(): void {
  // Gerar chave secreta aleatoria para esta sessao do app
  jwtSecret = randomBytes(64).toString('hex')

  // Se o safeStorage estiver disponivel, podemos persistir entre sessoes
  if (safeStorage.isEncryptionAvailable()) {
    try {
      const stored = process.env['ACADEMIA_JWT_SECRET']
      if (stored) {
        jwtSecret = safeStorage.decryptString(Buffer.from(stored, 'base64'))
      } else {
        const encrypted = safeStorage.encryptString(jwtSecret)
        process.env['ACADEMIA_JWT_SECRET'] = encrypted.toString('base64')
      }
    } catch {
      // Usar a chave gerada em memoria mesmo
    }
  }
}

/**
 * Cria um hash bcrypt de uma senha em texto plano.
 * Usado ao criar ou alterar a senha de um usuario.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS)
}

/**
 * Compara uma senha em texto plano com um hash bcrypt.
 * Retorna true se a senha confere, false caso contrario.
 */
export async function verifyPassword(plainPassword: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash)
}

/**
 * Gera um token JWT para o usuario autenticado.
 * O token e armazenado no main process e nunca enviado ao frontend.
 */
export function generateToken(user: {
  id: string
  name: string
  email: string
  role: string
}): string {
  if (!jwtSecret) {
    initializeAuthService()
  }

  const token = jwt.sign(
    {
      userId: user.id,
      role: user.role
    },
    jwtSecret!,
    { expiresIn: TOKEN_EXPIRATION }
  )

  // Armazenar token e dados do usuario na sessao do backend
  currentToken = token
  currentUser = { id: user.id, name: user.name, email: user.email, role: user.role }

  return token
}

/**
 * Valida se existe uma sessao ativa com token valido.
 * Chamada pelo middleware antes de cada operacao IPC.
 *
 * @returns Dados do usuario se o token for valido, null caso contrario
 */
export function validateSession(): { userId: string; role: string } | null {
  if (!currentToken || !jwtSecret) {
    return null
  }

  try {
    const decoded = jwt.verify(currentToken, jwtSecret) as { userId: string; role: string }
    return decoded
  } catch {
    // Token expirado ou invalido
    currentToken = null
    currentUser = null
    return null
  }
}

/**
 * Retorna os dados publicos do usuario logado na sessao atual.
 * Esses dados sao seguros para enviar ao frontend.
 */
export function getCurrentUser(): { id: string; name: string; email: string; role: string } | null {
  return currentUser
}

/**
 * Encerra a sessao do usuario, destruindo o token.
 */
export function logout(): void {
  currentToken = null
  currentUser = null
}

/**
 * Verifica se existe uma sessao ativa (sem validar o token completo).
 * Usado para verificacao rapida na interface.
 */
export function isAuthenticated(): boolean {
  return validateSession() !== null
}
