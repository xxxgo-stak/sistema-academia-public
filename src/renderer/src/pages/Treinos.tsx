import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ClipboardList, Trash2, Edit, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { formatDate, MUSCLE_GROUP_LABELS } from '../lib/utils'

/**
 * Pagina de listagem de fichas de treino.
 * Exibe todas as fichas com exercicios resumidos e acoes.
 */
export function Treinos(): JSX.Element {
  const navigate = useNavigate()
  const [workouts, setWorkouts] = useState<WorkoutPlanDTO[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadWorkouts() }, [])

  async function loadWorkouts(): Promise<void> {
    setLoading(true)
    const result = await window.api.workouts.list()
    if (result.success && result.data) setWorkouts(result.data)
    setLoading(false)
  }

  async function handleDelete(id: string, name: string): Promise<void> {
    if (!confirm(`Excluir a ficha "${name}"?`)) return
    const result = await window.api.workouts.delete(id)
    if (result.success) {
      toast.success('Ficha excluida')
      loadWorkouts()
    } else {
      toast.error(result.error || 'Erro ao excluir')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Fichas de Treino</h1>
          <p className="text-sm text-muted-foreground">{workouts.length} fichas cadastradas</p>
        </div>
        <button onClick={() => navigate('/treinos/novo')}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Nova Ficha
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : workouts.length === 0 ? (
        <div className="rounded-xl border border-border bg-card py-12 text-center">
          <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Nenhuma ficha de treino cadastrada</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {workouts.map((w) => (
            <div key={w.id} className="rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-sm">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{w.name}</h3>
                  <p className="text-sm text-muted-foreground">Aluno: {w.studentName}</p>
                  {w.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{w.description}</p>
                  )}
                </div>
                <div className="flex gap-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    w.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {w.active ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
              </div>

              {/* Lista resumida de exercicios */}
              <div className="mb-3 space-y-1.5">
                {w.exercises.slice(0, 4).map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-1.5 text-sm">
                    <span className="text-foreground">{ex.exerciseName}</span>
                    <span className="text-xs text-muted-foreground">
                      {ex.sets}x{ex.reps} {ex.weight ? `- ${ex.weight}` : ''}
                    </span>
                  </div>
                ))}
                {w.exercises.length > 4 && (
                  <p className="text-center text-xs text-muted-foreground">
                    +{w.exercises.length - 4} exercicios
                  </p>
                )}
              </div>

              {/* Acoes */}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  Criada em {formatDate(w.createdAt)} por {w.createdByName}
                </span>
                <div className="flex gap-1">
                  <button onClick={() => navigate(`/treinos/${w.id}`)} title="Editar"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(w.id, w.name)} title="Excluir"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
