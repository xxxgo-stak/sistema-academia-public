/**
 * Data Transfer Objects para pagamentos.
 * Controla exatamente quais dados financeiros o frontend pode acessar.
 */

export interface PaymentDTO {
  id: string
  studentId: string
  studentName: string
  amount: number
  dueDate: string
  paymentDate: string | null
  status: string
  method: string | null
  notes: string | null
  createdAt: string
}

export interface PaymentListDTO {
  payments: PaymentDTO[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface FinancialSummaryDTO {
  totalRevenue: number
  monthlyRevenue: number
  pendingPayments: number
  overduePayments: number
  overdueAmount: number
}
