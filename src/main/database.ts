import { PrismaClient } from '@prisma/client'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, copyFileSync } from 'fs'
import { execSync } from 'child_process'

// Instancia unica do Prisma para todo o processo principal
let prisma: PrismaClient | null = null

/**
 * Retorna o caminho do banco de dados SQLite.
 * Em desenvolvimento, usa a raiz do projeto.
 * Em producao, usa a pasta de dados do usuario (protegida pelo OS).
 */
function getDatabasePath(): string {
  if (app.isPackaged) {
    return join(app.getPath('userData'), 'academia.db')
  }
  return join(process.cwd(), 'prisma', 'academia.db')
}

/**
 * Retorna a URL de conexao do banco no formato que o Prisma espera.
 */
function getDatabaseUrl(): string {
  const dbPath = getDatabasePath()
  return `file:${dbPath}`
}

/**
 * Inicializa o banco de dados e executa as migrations necessarias.
 * Chamada uma unica vez quando o app inicia.
 */
export async function initializeDatabase(): Promise<void> {
  const databaseUrl = getDatabaseUrl()

  // Configurar variavel de ambiente para o Prisma encontrar o banco
  process.env.DATABASE_URL = databaseUrl

  // Em producao, copiar o schema do Prisma para o local correto
  if (app.isPackaged) {
    const schemaSource = join(process.resourcesPath, 'prisma', 'schema.prisma')
    const schemaTarget = join(app.getPath('userData'), 'schema.prisma')

    if (existsSync(schemaSource) && !existsSync(schemaTarget)) {
      copyFileSync(schemaSource, schemaTarget)
    }
  }

  // Criar/atualizar tabelas do banco de dados
  try {
    if (!app.isPackaged) {
      execSync('npx prisma db push --skip-generate', {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: databaseUrl },
        stdio: 'pipe'
      })
    }
  } catch (error) {
    console.error('Erro ao sincronizar banco de dados:', error)
  }

  // Inicializar o cliente Prisma
  prisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl }
    }
  })

  await prisma.$connect()
  console.log('Banco de dados conectado com sucesso')
}

/**
 * Retorna a instancia do Prisma para uso nos handlers IPC.
 * Lanca erro se chamada antes da inicializacao.
 */
export function getPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error('Banco de dados nao foi inicializado. Chame initializeDatabase() primeiro.')
  }
  return prisma
}

/**
 * Fecha a conexao com o banco de dados.
 * Chamada quando o app esta sendo encerrado.
 */
export async function disconnectDatabase(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect()
    prisma = null
  }
}
