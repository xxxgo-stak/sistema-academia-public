import { useState, useEffect, createContext, useContext } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Alunos } from './pages/Alunos'
import { AlunoForm } from './pages/AlunoForm'
import { Financeiro } from './pages/Financeiro'
import { Exercicios } from './pages/Exercicios'
import { Treinos } from './pages/Treinos'
import { TreinoForm } from './pages/TreinoForm'

/**
 * Contexto de autenticacao.
 * Compartilha o estado de login entre todos os componentes.
 */
interface AuthContextType {
  user: { id: string; name: string; email: string; role: string } | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  logout: async () => {}
})

export function useAuth(): AuthContextType {
  return useContext(AuthContext)
}

function App(): JSX.Element {
  const [user, setUser] = useState<AuthContextType['user']>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  // Verificar sessao ao iniciar o app
  useEffect(() => {
    async function checkSession(): Promise<void> {
      try {
        const result = await window.api.auth.check()
        if (result.success && result.data?.authenticated) {
          setUser(result.data.user)
          setIsAuthenticated(true)
        }
      } catch {
        // Sessao nao existe ou expirou
      } finally {
        setLoading(false)
      }
    }
    checkSession()
  }, [])

  // Funcao de login chamada pela tela de login
  async function handleLogin(
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> {
    const result = await window.api.auth.login({ email, password })

    if (result.success && result.data?.authenticated) {
      setUser(result.data.user)
      setIsAuthenticated(true)
      return { success: true }
    }

    return { success: false, error: result.error || 'Credenciais invalidas' }
  }

  // Funcao de logout
  async function handleLogout(): Promise<void> {
    await window.api.auth.logout()
    setUser(null)
    setIsAuthenticated(false)
  }

  // Tela de carregamento enquanto verifica a sessao
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Carregando...</div>
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login: handleLogin, logout: handleLogout }}>
      <HashRouter>
        <Routes>
          {/* Rota de login - acessivel sem autenticacao */}
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
          />

          {/* Rotas protegidas - requerem autenticacao */}
          <Route
            path="/"
            element={isAuthenticated ? <DashboardLayout /> : <Navigate to="/login" replace />}
          >
            <Route index element={<Dashboard />} />
            <Route path="alunos" element={<Alunos />} />
            <Route path="alunos/novo" element={<AlunoForm />} />
            <Route path="alunos/:id" element={<AlunoForm />} />
            <Route path="financeiro" element={<Financeiro />} />
            <Route path="exercicios" element={<Exercicios />} />
            <Route path="treinos" element={<Treinos />} />
            <Route path="treinos/novo" element={<TreinoForm />} />
            <Route path="treinos/:id" element={<TreinoForm />} />
          </Route>
        </Routes>
      </HashRouter>
      <Toaster position="top-right" richColors />
    </AuthContext.Provider>
  )
}

export default App
