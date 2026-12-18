/**
 * Data Transfer Objects para alunos.
 *
 * O backend nunca envia o modelo completo do banco para o frontend.
 * Estes DTOs definem exatamente quais campos o frontend pode ver.
 * Campos sensiveis como password_hash, tokens internos e dados brutos
 * do banco NUNCA sao incluidos.
 */

export interface StudentDTO {
  id: string
  name: string
  email: string
  phone: string | null
  cpf: string // Descriptografado no backend antes de enviar
  birthDate: string | null
  photoUrl: string | null
  status: string
  street: string | null
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string | null
  state: string | null
  zipCode: string | null
  planId: string | null
  planName: string | null
  planStartDate: string | null
  planEndDate: string | null
  createdAt: string
  updatedAt: string
}

export interface StudentListDTO {
  students: StudentDTO[]
  total: number
  page: number
  limit: number
  totalPages: number
}
