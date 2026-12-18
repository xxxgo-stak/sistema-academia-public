import { useState, useEffect } from 'react'
import {
  DollarSign, Plus, Search, Check, AlertTriangle, Clock, X
} from 'lucide-react'
import { toast } from 'sonner'
import { formatCurrency, formatDate, PAYMENT_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../lib/utils'

/**
 * Pagina de controle financeiro.
 * Lista pagamentos, registra novos, marca como pago e exibe resumo.
 */
export function Financeiro(): JSX.Element {
  const [payments, setPayments] = useState<PaymentDTO[]>([])
  const [students, setStudents] = useState<StudentDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showPayDialog, setShowPayDialog] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Formulario de novo pagamento
  const [form, setForm] = useState({
    studentId: '', amount: '', dueDate: '', method: '', notes: ''
  })

  // Formulario de marcar como pago
  const [payForm, setPayForm] = useState({ paymentDate: '', method: 'PIX' })

  useEffect(() => { loadPayments(); loadStudents() }, [page, statusFilter])

  async function loadPayments(): Promise<void> {
    setLoading(true)
    const result = await window.api.payments.list({
      status: statusFilter || undefined,
      page,
      limit: 20
    })
    if (result.success && result.data) {
      setPayments(result.data.payments)
      setTotal(result.data.total)
      setTotalPages(result.data.totalPages)
    }
    setLoading(false)
  }

  async function loadStudents(): Promise<void> {
    const result = await window.api.students.list({ status: 'ACTIVE', limit: 100 })
    if (result.success && result.data) setStudents(result.data.students)
  }

  async function handleCreatePayment(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    const result = await window.api.payments.create({
      studentId: form.studentId,
      amount: parseFloat(form.amount),
      dueDate: form.dueDate,
      method: form.method || undefined,
      notes: form.notes || undefined
    })
    if (result.success) {
      toast.success('Pagamento registrado com sucesso')
      setShowForm(false)
      setForm({ studentId: '', amount: '', dueDate: '', method: '', notes: '' })
      loadPayments()
    } else {
      toast.error(result.error || 'Erro ao registrar pagamento')
    }
  }

  async function handleMarkPaid(): Promise<void> {
    if (!showPayDialog) return
    const result = await window.api.payments.markPaid({
      id: showPayDialog,
      paymentDate: payForm.paymentDate,
      method: payForm.method
    })
    if (result.success) {
      toast.success('Pagamento confirmado com sucesso')
      setShowPayDialog(null)
      loadPayments()
    } else {
      toast.error(result.error || 'Erro ao confirmar pagamento')
    }
  }

  function getStatusIcon(status: string): JSX.Element {
    switch (status) {
      case 'PAID': return <Check className="h-3.5 w-3.5" />
      case 'OVERDUE': return <AlertTriangle className="h-3.5 w-3.5" />
      default: return <Clock className="h-3.5 w-3.5" />
    }
  }

  function getStatusColor(status: string): string {
    switch (status) {
      case 'PAID': return 'bg-emerald-50 text-emerald-700'
      case 'OVERDUE': return 'bg-red-50 text-red-700'
      default: return 'bg-amber-50 text-amber-700'
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabecalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Financeiro</h1>
          <p className="text-sm text-muted-foreground">{total} registros</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
          <Plus className="h-4 w-4" />
          Novo Pagamento
        </button>
      </div>

      {/* Filtro de status */}
      <div className="flex gap-3">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
          <option value="">Todos os status</option>
          <option value="PENDING">Pendentes</option>
          <option value="PAID">Pagos</option>
          <option value="OVERDUE">Vencidos</option>
        </select>
      </div>

      {/* Tabela de pagamentos */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Aluno</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Valor</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Vencimento</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Pagamento</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Metodo</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase text-muted-foreground">Acoes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  <td colSpan={7} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-muted" /></td>
                </tr>
              ))
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  Nenhum pagamento encontrado
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="border-b border-border transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{p.studentName}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-foreground">{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{formatDate(p.dueDate)}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{p.paymentDate ? formatDate(p.paymentDate) : '-'}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{p.method ? PAYMENT_METHOD_LABELS[p.method] || p.method : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(p.status)}`}>
                      {getStatusIcon(p.status)}
                      {PAYMENT_STATUS_LABELS[p.status] || p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status !== 'PAID' && (
                      <button onClick={() => {
                        setShowPayDialog(p.id)
                        setPayForm({ paymentDate: new Date().toISOString().split('T')[0], method: 'PIX' })
                      }}
                        className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100">
                        Confirmar Pagamento
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-sm text-muted-foreground">Pagina {page} de {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}
                className="rounded-lg border border-input px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">Anterior</button>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}
                className="rounded-lg border border-input px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">Proximo</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de novo pagamento */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Novo Pagamento</h2>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePayment} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Aluno *</label>
                <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
                  <option value="">Selecione...</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Valor (R$) *</label>
                <input type="number" step="0.01" min="0" value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })} required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Vencimento *</label>
                <input type="date" value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Observacoes</label>
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowForm(false)}
                  className="rounded-lg border border-input px-4 py-2 text-sm hover:bg-muted">Cancelar</button>
                <button type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Registrar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmar pagamento */}
      {showPayDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold text-foreground">Confirmar Pagamento</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Data do Pagamento *</label>
                <input type="date" value={payForm.paymentDate}
                  onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Metodo *</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
                  <option value="PIX">PIX</option>
                  <option value="CARTAO">Cartao</option>
                  <option value="DINHEIRO">Dinheiro</option>
                  <option value="BOLETO">Boleto</option>
                </select>
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowPayDialog(null)}
                  className="rounded-lg border border-input px-4 py-2 text-sm hover:bg-muted">Cancelar</button>
                <button onClick={handleMarkPaid}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">Confirmar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
