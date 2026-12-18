import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

/**
 * Script de seed para popular o banco de dados com dados iniciais.
 * Cria um usuario administrador padrao e planos de exemplo.
 *
 * Execute com: npm run prisma:seed
 *
 * IMPORTANTE: Mude a senha do admin padrao apos o primeiro acesso.
 * Os dados pessoais aqui NAO estao criptografados porque o seed
 * roda fora do Electron (sem acesso ao safeStorage).
 * O app criptografa automaticamente ao salvar novos registros.
 */

const prisma = new PrismaClient()

async function main(): Promise<void> {
  console.log('Iniciando seed do banco de dados...')

  // Criar usuario administrador padrao
  const adminPassword = await bcrypt.hash('admin123', 12)
  await prisma.user.upsert({
    where: { email: 'admin@academia.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@academia.com',
      passwordHash: adminPassword,
      role: 'ADMIN'
    }
  })
  console.log('Usuario admin criado (email: admin@academia.com, senha: admin123)')

  // Criar planos de exemplo
  const plans = [
    { name: 'Plano Mensal', type: 'MONTHLY', price: 89.90, durationDays: 30, description: 'Acesso mensal a todas as areas da academia' },
    { name: 'Plano Trimestral', type: 'QUARTERLY', price: 239.90, durationDays: 90, description: 'Acesso por 3 meses com desconto' },
    { name: 'Plano Semestral', type: 'SEMIANNUAL', price: 449.90, durationDays: 180, description: 'Acesso por 6 meses com desconto especial' },
    { name: 'Plano Anual', type: 'ANNUAL', price: 799.90, durationDays: 365, description: 'Melhor custo-beneficio - acesso por 1 ano' }
  ]

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { id: plan.type.toLowerCase() },
      update: {},
      create: { id: plan.type.toLowerCase(), ...plan }
    })
  }
  console.log('Planos criados: Mensal, Trimestral, Semestral, Anual')

  // Criar exercicios de exemplo
  const exercises = [
    { name: 'Supino Reto', muscleGroup: 'CHEST', description: 'Exercicio basico para peitoral' },
    { name: 'Supino Inclinado', muscleGroup: 'CHEST', description: 'Foco na parte superior do peito' },
    { name: 'Crucifixo', muscleGroup: 'CHEST', description: 'Isolamento para peitoral' },
    { name: 'Puxada Frontal', muscleGroup: 'BACK', description: 'Exercicio composto para costas' },
    { name: 'Remada Curvada', muscleGroup: 'BACK', description: 'Fortalecimento das costas' },
    { name: 'Remada Unilateral', muscleGroup: 'BACK', description: 'Trabalho unilateral de costas' },
    { name: 'Desenvolvimento Militar', muscleGroup: 'SHOULDERS', description: 'Exercicio composto para ombros' },
    { name: 'Elevacao Lateral', muscleGroup: 'SHOULDERS', description: 'Isolamento do deltoide lateral' },
    { name: 'Rosca Direta', muscleGroup: 'BICEPS', description: 'Exercicio basico para biceps' },
    { name: 'Rosca Alternada', muscleGroup: 'BICEPS', description: 'Trabalho unilateral de biceps' },
    { name: 'Triceps Pulley', muscleGroup: 'TRICEPS', description: 'Isolamento para triceps na polia' },
    { name: 'Triceps Testa', muscleGroup: 'TRICEPS', description: 'Exercicio com barra para triceps' },
    { name: 'Agachamento Livre', muscleGroup: 'QUADRICEPS', description: 'Exercicio composto fundamental' },
    { name: 'Leg Press', muscleGroup: 'QUADRICEPS', description: 'Exercicio para quadriceps e gluteos' },
    { name: 'Cadeira Extensora', muscleGroup: 'QUADRICEPS', description: 'Isolamento de quadriceps' },
    { name: 'Mesa Flexora', muscleGroup: 'HAMSTRINGS', description: 'Isolamento de posteriores' },
    { name: 'Stiff', muscleGroup: 'HAMSTRINGS', description: 'Exercicio para posteriores e gluteos' },
    { name: 'Hip Thrust', muscleGroup: 'GLUTES', description: 'Exercicio principal para gluteos' },
    { name: 'Panturrilha em Pe', muscleGroup: 'CALVES', description: 'Exercicio para panturrilhas' },
    { name: 'Abdominal Crunch', muscleGroup: 'ABS', description: 'Exercicio basico para abdomen' },
    { name: 'Prancha', muscleGroup: 'ABS', description: 'Isometria para core' },
    { name: 'Esteira', muscleGroup: 'CARDIO', description: 'Caminhada ou corrida' },
    { name: 'Bicicleta Ergometrica', muscleGroup: 'CARDIO', description: 'Cardio de baixo impacto' }
  ]

  for (const exercise of exercises) {
    const existing = await prisma.exercise.findFirst({ where: { name: exercise.name } })
    if (!existing) {
      await prisma.exercise.create({ data: exercise })
    }
  }
  console.log(`${exercises.length} exercicios de exemplo criados`)

  console.log('Seed concluido com sucesso!')
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
