import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Plus, Trash2, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { MUSCLE_GROUP_LABELS } from '../lib/utils'

/**
 * Pagina de criacao e edicao de fichas de treino.
 * Permite selecionar exercicios do catalogo e definir series, reps, descanso e carga.
 */

interface ExerciseItem {
  exerciseId: string
  exerciseName: string
  muscleGroup: string
  order: number
  sets: number
  reps: string
  restSeconds: number | undefined
  weight: string
  notes: string
}

export function TreinoForm(): JSX.Element {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [students, setStudents] = useState<StudentDTO[]>([])
  const [exercises, setExercises] = useState<ExerciseDTO[]>([])
  const [form, setForm] = useState({
    name: '', description: '', studentId: '', startDate: '', endDate: ''
  })
  const [selectedExercises, setSelectedExercises] = useState<ExerciseItem[]>([])

  useEffect(() => {
    loadStudents()
    loadExercises()
    if (isEditing) loadWorkout()
  }, [id])

  async function loadStudents(): Promise<void> {
    const result = await window.api.students.list({ status: 'ACTIVE', limit: 100 })
    if (result.success && result.data) setStudents(result.data.students)
  }

  async function loadExercises(): Promise<void> {
    const result = await window.api.exercises.list()
    if (result.success && result.data) setExercises(result.data)
  }

  async function loadWorkout(): Promise<void> {
    if (!id) return
    const result = await window.api.workouts.get(id)
    if (result.success && result.data) {
      const w = result.data
      setForm({
        name: w.name, description: w.description || '',
        studentId: w.studentId, startDate: w.startDate || '', endDate: w.endDate || ''
      })
      setSelectedExercises(w.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        exerciseName: e.exerciseName,
        muscleGroup: e.muscleGroup,
        order: e.order,
        sets: e.sets,
        reps: e.reps,
        restSeconds: e.restSeconds ?? undefined,
        weight: e.weight || '',
        notes: e.notes || ''
      })))
    }
  }

  function addExercise(exerciseId: string): void {
    const exercise = exercises.find((e) => e.id === exerciseId)
    if (!exercise) return

    // Evitar duplicatas
    if (selectedExercises.some((e) => e.exerciseId === exerciseId)) {
      toast.error('Exercicio ja adicionado')
      return
    }

    setSelectedExercises([...selectedExercises, {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      order: selectedExercises.length,
      sets: 3,
      reps: '12',
      restSeconds: 60,
      weight: '',
      notes: ''
    }])
  }

  function removeExercise(index: number): void {
    setSelectedExercises(selectedExercises.filter((_, i) => i !== index))
  }

  function updateExercise(index: number, field: string, value: string | number): void {
    const updated = [...selectedExercises]
    ;(updated[index] as Record<string, unknown>)[field] = value
    setSelectedExercises(updated)
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    if (selectedExercises.length === 0) {
      toast.error('Adicione ao menos um exercicio')
      return
    }

    setLoading(true)
    const data = {
      ...form,
      ...(isEditing ? { id } : {}),
      exercises: selectedExercises.map((ex, i) => ({
        exerciseId: ex.exerciseId,
        order: i,
        sets: ex.sets,
        reps: ex.reps,
        restSeconds: ex.restSeconds,
        weight: ex.weight || undefined,
        notes: ex.notes || undefined
      }))
    }

    const result = isEditing
      ? await window.api.workouts.update(data)
      : await window.api.workouts.create(data)

    if (result.success) {
      toast.success(isEditing ? 'Ficha atualizada' : 'Ficha criada com sucesso')
      navigate('/treinos')
    } else {
      toast.error(result.error || 'Erro ao salvar ficha')
    }
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/treinos')}
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {isEditing ? 'Editar Ficha de Treino' : 'Nova Ficha de Treino'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informacoes basicas */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Informacoes da Ficha</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nome da Ficha *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                required placeholder="Ex: Treino A - Peito e Triceps"
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Aluno *</label>
              <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
                <option value="">Selecione...</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Descricao</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Inicio</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Fim</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
          </div>
        </div>

        {/* Seletor de exercicios */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Exercicios ({selectedExercises.length})</h2>
            <div className="flex items-center gap-2">
              <select onChange={(e) => { if (e.target.value) { addExercise(e.target.value); e.target.value = '' } }}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary">
                <option value="">Adicionar exercicio...</option>
                {exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({MUSCLE_GROUP_LABELS[ex.muscleGroup]})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedExercises.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-border py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Selecione exercicios no menu acima para montar a ficha
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedExercises.map((ex, index) => (
                <div key={`${ex.exerciseId}-${index}`}
                  className="rounded-lg border border-border bg-muted/30 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <span className="font-medium text-foreground">{ex.exerciseName}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {MUSCLE_GROUP_LABELS[ex.muscleGroup]}
                      </span>
                    </div>
                    <button type="button" onClick={() => removeExercise(index)}
                      className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Series</label>
                      <input type="number" min="1" value={ex.sets}
                        onChange={(e) => updateExercise(index, 'sets', parseInt(e.target.value) || 1)}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Repeticoes</label>
                      <input value={ex.reps} placeholder="12 ou 10-12"
                        onChange={(e) => updateExercise(index, 'reps', e.target.value)}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Descanso (seg)</label>
                      <input type="number" min="0" value={ex.restSeconds || ''}
                        onChange={(e) => updateExercise(index, 'restSeconds', parseInt(e.target.value) || 0)}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-muted-foreground">Carga</label>
                      <input value={ex.weight} placeholder="20kg"
                        onChange={(e) => updateExercise(index, 'weight', e.target.value)}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botoes */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/treinos')}
            className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium hover:bg-muted">Cancelar</button>
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            <Save className="h-4 w-4" />
            {loading ? 'Salvando...' : 'Salvar Ficha'}
          </button>
        </div>
      </form>
    </div>
  )
}
