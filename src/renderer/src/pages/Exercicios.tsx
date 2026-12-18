import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, X, Dumbbell } from 'lucide-react'
import { toast } from 'sonner'
import { MUSCLE_GROUP_LABELS } from '../lib/utils'

/**
 * Pagina de catalogo de exercicios.
 * CRUD completo com filtro por grupo muscular.
 * Formulario de criacao/edicao em modal.
 */
export function Exercicios(): JSX.Element {
  const [exercises, setExercises] = useState<ExerciseDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [muscleFilter, setMuscleFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: '', muscleGroup: 'CHEST', description: '', videoUrl: '', imageUrl: ''
  })

  useEffect(() => { loadExercises() }, [muscleFilter])

  useEffect(() => {
    const timer = setTimeout(() => loadExercises(), 300)
    return () => clearTimeout(timer)
  }, [search])

  async function loadExercises(): Promise<void> {
    setLoading(true)
    const result = await window.api.exercises.list({
      muscleGroup: muscleFilter || undefined,
      search: search || undefined
    })
    if (result.success && result.data) setExercises(result.data)
    setLoading(false)
  }

  function openNewForm(): void {
    setEditingId(null)
    setForm({ name: '', muscleGroup: 'CHEST', description: '', videoUrl: '', imageUrl: '' })
    setShowForm(true)
  }

  function openEditForm(exercise: ExerciseDTO): void {
    setEditingId(exercise.id)
    setForm({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      description: exercise.description || '',
      videoUrl: exercise.videoUrl || '',
      imageUrl: exercise.imageUrl || ''
    })
    setShowForm(true)
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    const data = { ...form, ...(editingId ? { id: editingId } : {}) }
    const result = editingId
      ? await window.api.exercises.update(data)
      : await window.api.exercises.create(data)

    if (result.success) {
      toast.success(editingId ? 'Exercicio atualizado' : 'Exercicio cadastrado')
      setShowForm(false)
      loadExercises()
    } else {
      toast.error(result.error || 'Erro ao salvar exercicio')
    }
  }

  async function handleDelete(id: string, name: string): Promise<void> {
    if (!confirm(`Excluir o exercicio "${name}"?`)) return
    const result = await window.api.exercises.delete(id)
    if (result.success) {
      toast.success('Exercicio excluido')
      loadExercises()
    } else {
      toast.error(result.error || 'Erro ao excluir')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Exercicios</h1>
          <p className="text-sm text-muted-foreground">{exercises.length} exercicios cadastrados</p>
        </div>
        <button onClick={openNewForm}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Novo Exercicio
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input type="text" placeholder="Buscar exercicio..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        </div>
        <select value={muscleFilter} onChange={(e) => setMuscleFilter(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
          <option value="">Todos os grupos</option>
          {Object.entries(MUSCLE_GROUP_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Grid de exercicios */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="rounded-xl border border-border bg-card py-12 text-center">
          <Dumbbell className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Nenhum exercicio encontrado</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {exercises.map((ex) => (
            <div key={ex.id} className="rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-sm">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-foreground">{ex.name}</h3>
                  <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {MUSCLE_GROUP_LABELS[ex.muscleGroup] || ex.muscleGroup}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEditForm(ex)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(ex.id, ex.name)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {ex.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">{ex.description}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal de formulario */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editingId ? 'Editar Exercicio' : 'Novo Exercicio'}</h2>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Nome *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Grupo Muscular *</label>
                <select value={form.muscleGroup} onChange={(e) => setForm({ ...form, muscleGroup: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
                  {Object.entries(MUSCLE_GROUP_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Descricao</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">URL do Video</label>
                <input value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  placeholder="https://youtube.com/..."
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowForm(false)}
                  className="rounded-lg border border-input px-4 py-2 text-sm hover:bg-muted">Cancelar</button>
                <button type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                  {editingId ? 'Atualizar' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
