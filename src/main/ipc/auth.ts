import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { verifyPassword, generateToken, logout, getCurrentUser, isAuthenticated } from '../auth.service'
import { decrypt } from '../crypto.service'
import { z } from 'zod'

/**
 * Handlers IPC para autenticacao.
 * O canal auth:login e o unico que nao exige um token JWT valido,
 * pois e por onde o usuario obtem o token.
 */

// Schema de validacao para login
const loginSchema = z.object({
  email: z.string().email('Email invalido'),
  password: z.string().min(1, 'Senha obrigatoria')
})

export function registerAuthHandlers(): void {
  // Login: valida credenciais e gera sessao JWT
  registerSecureHandler(
    'auth:login',
    async (data: { email: string; password: string }) => {
      const prisma = getPrisma()

      // Buscar todos os usuarios para comparar o email descriptografado
      const users = await prisma.user.findMany()

      // Encontrar o usuario cujo email descriptografado confere
      const user = users.find((u) => {
        const decryptedEmail = decrypt(u.email)
        return decryptedEmail.toLowerCase() === data.email.toLowerCase()
      })

      if (!user) {
        throw new Error('Email ou senha incorretos')
      }

      // Verificar a senha contra o hash bcrypt
      const passwordValid = await verifyPassword(data.password, user.passwordHash)
      if (!passwordValid) {
        throw new Error('Email ou senha incorretos')
      }

      // Gerar token JWT e iniciar sessao no backend
      const decryptedName = decrypt(user.name)
      const decryptedEmail = decrypt(user.email)
      generateToken({
        id: user.id,
        name: decryptedName,
        email: decryptedEmail,
        role: user.role
      })

      // Retornar apenas dados publicos para o frontend
      return {
        authenticated: true,
        user: {
          id: user.id,
          name: decryptedName,
          email: decryptedEmail,
          role: user.role
        }
      }
    },
    loginSchema
  )

  // Logout: encerra a sessao e destroi o token
  registerSecureHandler('auth:logout', async () => {
    logout()
    return { authenticated: false }
  })

  // Verificacao de sessao: checa se o usuario ainda esta logado
  registerSecureHandler('auth:check', async () => {
    const authenticated = isAuthenticated()
    const user = getCurrentUser()

    return {
      authenticated,
      user: authenticated ? user : null
    }
  })
}
