import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { toast } from 'sonner'
import { PLAN_TYPE_LABELS } from '../lib/utils'

/**
 * Formulario de cadastro e edicao de alunos.
 * Os dados sao enviados para o backend onde serao criptografados antes de salvar.
 */
export function AlunoForm(): JSX.Element {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [plans, setPlans] = useState<PlanDTO[]>([])
  const [form, setForm] = useState({
    name: '', email: '', phone: '', cpf: '', birthDate: '',
    street: '', number: '', complement: '', neighborhood: '',
    city: '', state: '', zipCode: '', planId: '',
    planStartDate: '', planEndDate: ''
  })

  useEffect(() => {
    loadPlans()
    if (isEditing) loadStudent()
  }, [id])

  async function loadPlans(): Promise<void> {
    const result = await window.api.plans.list()
    if (result.success && result.data) setPlans(result.data)
  }

  async function loadStudent(): Promise<void> {
    if (!id) return
    const result = await window.api.students.get(id)
    if (result.success && result.data) {
      const s = result.data
      setForm({
        name: s.name, email: s.email, phone: s.phone || '', cpf: s.cpf,
        birthDate: s.birthDate || '', street: s.street || '', number: s.number || '',
        complement: s.complement || '', neighborhood: s.neighborhood || '',
        city: s.city || '', state: s.state || '', zipCode: s.zipCode || '',
        planId: s.planId || '', planStartDate: s.planStartDate || '',
        planEndDate: s.planEndDate || ''
      })
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  // Aplicar mascara de CPF enquanto o usuario digita
  function handleCPFChange(e: React.ChangeEvent<HTMLInputElement>): void {
    let value = e.target.value.replace(/\D/g, '').slice(0, 11)
    if (value.length > 9) value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4')
    else if (value.length > 6) value = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3')
    else if (value.length > 3) value = value.replace(/(\d{3})(\d{1,3})/, '$1.$2')
    setForm({ ...form, cpf: value })
  }

  // Aplicar mascara de telefone
  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>): void {
    let value = e.target.value.replace(/\D/g, '').slice(0, 11)
    if (value.length > 6) value = value.replace(/(\d{2})(\d{4,5})(\d{1,4})/, '($1) $2-$3')
    else if (value.length > 2) value = value.replace(/(\d{2})(\d{1,5})/, '($1) $2')
    setForm({ ...form, phone: value })
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setLoading(true)

    const data = {
      ...form,
      cpf: form.cpf.replace(/\D/g, ''), // Enviar CPF sem mascara
      phone: form.phone.replace(/\D/g, ''),
      ...(isEditing ? { id } : {})
    }

    const result = isEditing
      ? await window.api.students.update(data)
      : await window.api.students.create(data)

    if (result.success) {
      toast.success(isEditing ? 'Aluno atualizado com sucesso' : 'Aluno cadastrado com sucesso')
      navigate('/alunos')
    } else {
      toast.error(result.error || 'Erro ao salvar aluno')
    }

    setLoading(false)
  }

  return (
    <div className="space-y-6">
      {/* Cabecalho */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/alunos')}
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {isEditing ? 'Editar Aluno' : 'Novo Aluno'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dados pessoais */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Dados Pessoais</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Nome *</label>
              <input name="name" value={form.name} onChange={handleChange} required
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Email *</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">CPF *</label>
              <input name="cpf" value={form.cpf} onChange={handleCPFChange} required placeholder="000.000.000-00"
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Telefone</label>
              <input name="phone" value={form.phone} onChange={handlePhoneChange} placeholder="(00) 00000-0000"
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Data de Nascimento</label>
              <input name="birthDate" type="date" value={form.birthDate} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
        </div>

        {/* Endereco */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Endereco</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-foreground">Rua</label>
              <input name="street" value={form.street} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Numero</label>
              <input name="number" value={form.number} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Complemento</label>
              <input name="complement" value={form.complement} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Bairro</label>
              <input name="neighborhood" value={form.neighborhood} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Cidade</label>
              <input name="city" value={form.city} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Estado</label>
              <input name="state" value={form.state} onChange={handleChange} maxLength={2} placeholder="SP"
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">CEP</label>
              <input name="zipCode" value={form.zipCode} onChange={handleChange} placeholder="00000-000"
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
        </div>

        {/* Plano */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Plano</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Plano</label>
              <select name="planId" value={form.planId} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary">
                <option value="">Sem plano</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} - {PLAN_TYPE_LABELS[p.type]} - R$ {p.price.toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Inicio do Plano</label>
              <input name="planStartDate" type="date" value={form.planStartDate} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Fim do Plano</label>
              <input name="planEndDate" type="date" value={form.planEndDate} onChange={handleChange}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
        </div>

        {/* Botoes */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/alunos')}
            className="rounded-lg border border-input px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
            <Save className="h-4 w-4" />
            {loading ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}
