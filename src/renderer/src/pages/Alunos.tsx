import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, UserCheck, UserX, Edit, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { toast } from 'sonner'
import { formatCPF, formatPhone, formatDate, STUDENT_STATUS_LABELS } from '../lib/utils'

/**
 * Pagina de listagem de alunos.
 * Busca, filtros, tabela com acoes (editar, excluir, ativar/desativar).
 */
export function Alunos(): JSX.Element {
  const navigate = useNavigate()
  const [students, setStudents] = useState<StudentDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadStudents()
  }, [page, statusFilter])

  // Buscar com debounce quando o texto de busca muda
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      loadStudents()
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  async function loadStudents(): Promise<void> {
    setLoading(true)
    const result = await window.api.students.list({
      search: search || undefined,
      status: statusFilter || undefined,
      page,
      limit: 20
    })

    if (result.success && result.data) {
      setStudents(result.data.students)
      setTotal(result.data.total)
      setTotalPages(result.data.totalPages)
    }
    setLoading(false)
  }

  async function handleToggleStatus(id: string): Promise<void> {
    const result = await window.api.students.toggleStatus(id)
    if (result.success) {
      toast.success('Status atualizado com sucesso')
      loadStudents()
    } else {
      toast.error(result.error || 'Erro ao atualizar status')
    }
  }

  async function handleDelete(id: string, name: string): Promise<void> {
    if (!confirm(`Tem certeza que deseja excluir o aluno "${name}"?`)) return

    const result = await window.api.students.delete(id)
    if (result.success) {
      toast.success('Aluno excluido com sucesso')
      loadStudents()
    } else {
      toast.error(result.error || 'Erro ao excluir aluno')
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabecalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Alunos</h1>
          <p className="text-sm text-muted-foreground">{total} alunos cadastrados</p>
        </div>
        <button
          onClick={() => navigate('/alunos/novo')}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Novo Aluno
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nome, CPF ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
          className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Ativos</option>
          <option value="INACTIVE">Inativos</option>
        </select>
      </div>

      {/* Tabela de alunos */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Nome</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">CPF</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Telefone</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Plano</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">Cadastro</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase text-muted-foreground">Acoes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-4 animate-pulse rounded bg-muted" />
                  </td>
                </tr>
              ))
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  Nenhum aluno encontrado
                </td>
              </tr>
            ) : (
              students.map((student) => (
                <tr key={student.id} className="border-b border-border transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                        {student.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{student.name}</p>
                        <p className="text-xs text-muted-foreground">{student.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{formatCPF(student.cpf)}</td>
                  <td className="px-4 py-3 text-sm text-foreground">
                    {student.phone ? formatPhone(student.phone) : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{student.planName || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        student.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {STUDENT_STATUS_LABELS[student.status] || student.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(student.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleToggleStatus(student.id)}
                        title={student.status === 'ACTIVE' ? 'Desativar' : 'Ativar'}
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        {student.status === 'ACTIVE' ? (
                          <ToggleRight className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={() => navigate(`/alunos/${student.id}`)}
                        title="Editar"
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id, student.name)}
                        title="Excluir"
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Paginacao */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-sm text-muted-foreground">
              Pagina {page} de {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="rounded-lg border border-input px-3 py-1.5 text-sm transition-colors hover:bg-muted disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="rounded-lg border border-input px-3 py-1.5 text-sm transition-colors hover:bg-muted disabled:opacity-50"
              >
                Proximo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
