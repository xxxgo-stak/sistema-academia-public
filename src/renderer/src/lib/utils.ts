import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Combina classes CSS condicionalmente usando clsx e tailwind-merge.
 * Usado por todos os componentes shadcn/ui.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Formata um valor numerico como moeda brasileira (R$).
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value)
}

/**
 * Aplica mascara de CPF no formato 000.000.000-00.
 */
export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, '')
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/**
 * Remove a mascara do CPF, deixando apenas digitos.
 */
export function cleanCPF(cpf: string): string {
  return cpf.replace(/\D/g, '')
}

/**
 * Aplica mascara de telefone no formato (00) 00000-0000 ou (00) 0000-0000.
 */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
  if (digits.length === 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return phone
}

/**
 * Formata uma data ISO para o formato brasileiro (DD/MM/AAAA).
 */
export function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR')
}

/**
 * Formata uma data ISO para exibicao relativa ("ha 2 dias", "hoje", etc.).
 */
export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Hoje'
  if (diffDays === 1) return 'Ontem'
  if (diffDays < 7) return `Ha ${diffDays} dias`
  if (diffDays < 30) return `Ha ${Math.floor(diffDays / 7)} semanas`
  return formatDate(dateStr)
}

/**
 * Labels em portugues para os grupos musculares.
 */
export const MUSCLE_GROUP_LABELS: Record<string, string> = {
  CHEST: 'Peito',
  BACK: 'Costas',
  SHOULDERS: 'Ombros',
  BICEPS: 'Biceps',
  TRICEPS: 'Triceps',
  FOREARMS: 'Antebracos',
  ABS: 'Abdomen',
  QUADRICEPS: 'Quadriceps',
  HAMSTRINGS: 'Posteriores',
  GLUTES: 'Gluteos',
  CALVES: 'Panturrilhas',
  FULL_BODY: 'Corpo Inteiro',
  CARDIO: 'Cardio'
}

/**
 * Labels em portugues para os tipos de plano.
 */
export const PLAN_TYPE_LABELS: Record<string, string> = {
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  SEMIANNUAL: 'Semestral',
  ANNUAL: 'Anual'
}

/**
 * Labels em portugues para os status de pagamento.
 */
export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PAID: 'Pago',
  PENDING: 'Pendente',
  OVERDUE: 'Vencido'
}

/**
 * Labels em portugues para os metodos de pagamento.
 */
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: 'PIX',
  CARTAO: 'Cartao',
  DINHEIRO: 'Dinheiro',
  BOLETO: 'Boleto'
}

/**
 * Labels em portugues para os status de aluno.
 */
export const STUDENT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo'
}
