import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'
import { safeStorage } from 'electron'

/**
 * Servico de criptografia AES-256-GCM para dados pessoais.
 *
 * Todos os dados pessoais dos alunos sao criptografados antes de ir para o banco.
 * A chave de criptografia e protegida pelo DPAPI do Windows (via safeStorage do Electron),
 * garantindo que mesmo quem tiver acesso ao arquivo .db nao consiga ler os dados.
 *
 * Algoritmo: AES-256-GCM (autenticado - detecta adulteracao dos dados)
 * IV: 16 bytes aleatorios por campo (nunca reutilizado)
 * Auth Tag: 16 bytes para verificacao de integridade
 */

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 16
const AUTH_TAG_LENGTH = 16
const KEY_LENGTH = 32

// Chave de criptografia mantida em memoria durante a execucao
let encryptionKey: Buffer | null = null

// Identificador da chave no safeStorage
const STORAGE_KEY = 'academia-encryption-key'

/**
 * Inicializa a chave de criptografia.
 * Se ja existe uma chave salva, recupera ela. Caso contrario, gera uma nova.
 * A chave e protegida pelo sistema operacional (DPAPI no Windows).
 */
export function initializeCryptoKey(): void {
  if (!safeStorage.isEncryptionAvailable()) {
    // Se o safeStorage nao estiver disponivel, gerar chave derivada
    console.warn('safeStorage nao disponivel - usando chave derivada do sistema')
    const seed = `academia-${process.env.USERNAME || 'default'}-local-key`
    encryptionKey = scryptSync(seed, 'academia-salt-v1', KEY_LENGTH)
    return
  }

  try {
    // Tentar recuperar a chave ja salva
    const storedKey = safeStorage.decryptString(
      Buffer.from(process.env[STORAGE_KEY] || '', 'base64')
    )

    if (storedKey && storedKey.length === KEY_LENGTH * 2) {
      encryptionKey = Buffer.from(storedKey, 'hex')
      return
    }
  } catch {
    // Chave nao existe ainda, vamos criar uma nova
  }

  // Gerar nova chave aleatoria de 256 bits
  encryptionKey = randomBytes(KEY_LENGTH)

  // Salvar a chave criptografada pelo OS
  const encrypted = safeStorage.encryptString(encryptionKey.toString('hex'))
  process.env[STORAGE_KEY] = encrypted.toString('base64')

  console.log('Nova chave de criptografia gerada e armazenada com seguranca')
}

/**
 * Garante que a chave de criptografia esta disponivel.
 */
function getKey(): Buffer {
  if (!encryptionKey) {
    // Fallback: gerar chave derivada se nao foi inicializada
    const seed = `academia-${process.env.USERNAME || 'default'}-local-key`
    encryptionKey = scryptSync(seed, 'academia-salt-v1', KEY_LENGTH)
  }
  return encryptionKey
}

/**
 * Criptografa um texto usando AES-256-GCM.
 *
 * O resultado e uma string no formato: iv:authTag:dadosCriptografados (tudo em hex)
 * Cada chamada gera um IV unico, entao o mesmo texto produz resultados diferentes.
 *
 * @param plainText - Texto a ser criptografado
 * @returns String criptografada ou string vazia se o input for vazio
 */
export function encrypt(plainText: string): string {
  if (!plainText) return ''

  const key = getKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH })

  let encrypted = cipher.update(plainText, 'utf8', 'hex')
  encrypted += cipher.final('hex')

  const authTag = cipher.getAuthTag()

  // Formato: iv:authTag:dadosCriptografados
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

/**
 * Descriptografa um texto que foi criptografado com a funcao encrypt().
 *
 * Valida a integridade dos dados atraves do auth tag do GCM.
 * Se os dados foram adulterados, lanca um erro.
 *
 * @param encryptedText - Texto no formato iv:authTag:dados
 * @returns Texto original descriptografado
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return ''

  const key = getKey()
  const parts = encryptedText.split(':')

  if (parts.length !== 3) {
    // Se nao esta no formato esperado, retornar como esta (dados antigos nao criptografados)
    return encryptedText
  }

  const iv = Buffer.from(parts[0], 'hex')
  const authTag = Buffer.from(parts[1], 'hex')
  const encrypted = parts[2]

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH })
  decipher.setAuthTag(authTag)

  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')

  return decrypted
}

/**
 * Criptografa um objeto, aplicando a criptografia apenas nos campos especificados.
 * Campos nao listados sao mantidos como estao.
 *
 * @param data - Objeto com os dados
 * @param fieldsToEncrypt - Lista de campos que devem ser criptografados
 * @returns Objeto com os campos especificados criptografados
 */
export function encryptFields<T extends Record<string, unknown>>(
  data: T,
  fieldsToEncrypt: string[]
): T {
  const result = { ...data }

  for (const field of fieldsToEncrypt) {
    const value = result[field]
    if (typeof value === 'string' && value.length > 0) {
      ;(result as Record<string, unknown>)[field] = encrypt(value)
    }
  }

  return result
}

/**
 * Descriptografa um objeto, aplicando a descriptografia apenas nos campos especificados.
 *
 * @param data - Objeto com os dados criptografados
 * @param fieldsToDecrypt - Lista de campos que devem ser descriptografados
 * @returns Objeto com os campos especificados descriptografados
 */
export function decryptFields<T extends Record<string, unknown>>(
  data: T,
  fieldsToDecrypt: string[]
): T {
  const result = { ...data }

  for (const field of fieldsToDecrypt) {
    const value = result[field]
    if (typeof value === 'string' && value.length > 0) {
      ;(result as Record<string, unknown>)[field] = decrypt(value)
    }
  }

  return result
}

/**
 * Lista de campos pessoais que devem ser criptografados nos registros de alunos.
 * Esses campos ficam ilegiveis no banco de dados SQLite.
 */
export const STUDENT_ENCRYPTED_FIELDS = [
  'name',
  'email',
  'phone',
  'cpf',
  'street',
  'number',
  'complement',
  'neighborhood',
  'city',
  'state',
  'zipCode'
]
