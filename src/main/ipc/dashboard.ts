import { registerSecureHandler } from '../middleware'
import { getPrisma } from '../database'
import { decrypt } from '../crypto.service'

/**
 * Handler IPC para metricas do dashboard.
 * Agrega dados de alunos, pagamentos e treinos para exibicao resumida.
 */

interface DashboardStats {
  totalStudents: number
  activeStudents: number
  inactiveStudents: number
  monthlyRevenue: number
  pendingPayments: number
  overduePayments: number
  overdueAmount: number
  recentStudents: { id: string; name: string; status: string; createdAt: string }[]
  overdueList: { id: string; studentName: string; amount: number; dueDate: string }[]
  monthlyRevenueChart: { month: string; revenue: number }[]
}

export function registerDashboardHandlers(): void {
  registerSecureHandler('dashboard:stats', async (): Promise<DashboardStats> => {
    const prisma = getPrisma()

    // Data atual para calculo de metricas
    const now = new Date()
    const currentMonth = now.toISOString().slice(0, 7) // YYYY-MM
    const today = now.toISOString().split('T')[0]

    // Atualizar pagamentos vencidos automaticamente
    await prisma.payment.updateMany({
      where: {
        status: 'PENDING',
        dueDate: { lt: today }
      },
      data: { status: 'OVERDUE' }
    })

    // Buscar todas as metricas em paralelo para performance
    const [
      totalStudents,
      activeStudents,
      inactiveStudents,
      allPayments,
      overduePaymentsList,
      recentStudentsList
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.student.count({ where: { status: 'INACTIVE' } }),
      prisma.payment.findMany(),
      prisma.payment.findMany({
        where: { status: 'OVERDUE' },
        include: { student: true },
        orderBy: { dueDate: 'asc' },
        take: 10
      }),
      prisma.student.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ])

    // Calcular receita do mes atual (pagamentos pagos neste mes)
    const monthlyRevenue = allPayments
      .filter((p) => p.status === 'PAID' && p.paymentDate?.startsWith(currentMonth))
      .reduce((sum, p) => sum + p.amount, 0)

    // Contar pagamentos pendentes e vencidos
    const pendingPayments = allPayments.filter((p) => p.status === 'PENDING').length
    const overduePayments = allPayments.filter((p) => p.status === 'OVERDUE').length
    const overdueAmount = allPayments
      .filter((p) => p.status === 'OVERDUE')
      .reduce((sum, p) => sum + p.amount, 0)

    // Calcular receita mensal dos ultimos 6 meses para o grafico
    const monthlyRevenueChart: { month: string; revenue: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthKey = d.toISOString().slice(0, 7)
      const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
      const revenue = allPayments
        .filter((p) => p.status === 'PAID' && p.paymentDate?.startsWith(monthKey))
        .reduce((sum, p) => sum + p.amount, 0)

      monthlyRevenueChart.push({ month: monthLabel, revenue })
    }

    // Preparar lista de alunos recentes (descriptografar nomes)
    const recentStudents = recentStudentsList.map((s) => ({
      id: s.id,
      name: decrypt(s.name),
      status: s.status,
      createdAt: s.createdAt.toISOString()
    }))

    // Preparar lista de pagamentos vencidos (descriptografar nomes)
    const overdueList = overduePaymentsList.map((p) => ({
      id: p.id,
      studentName: decrypt(p.student.name),
      amount: p.amount,
      dueDate: p.dueDate
    }))

    return {
      totalStudents,
      activeStudents,
      inactiveStudents,
      monthlyRevenue,
      pendingPayments,
      overduePayments,
      overdueAmount,
      recentStudents,
      overdueList,
      monthlyRevenueChart
    }
  })
}
