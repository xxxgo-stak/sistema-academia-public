import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Dumbbell,
  ClipboardList,
  LogOut
} from 'lucide-react'
import { useAuth } from '../../App'

/**
 * Sidebar de navegacao principal.
 * Design profissional com icones Lucide e sem emojis.
 * Destaca a pagina ativa com cor de fundo.
 */

const menuItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/alunos', icon: Users, label: 'Alunos' },
  { to: '/financeiro', icon: DollarSign, label: 'Financeiro' },
  { to: '/exercicios', icon: Dumbbell, label: 'Exercicios' },
  { to: '/treinos', icon: ClipboardList, label: 'Treinos' }
]

export function Sidebar(): JSX.Element {
  const { user, logout } = useAuth()

  return (
    <aside className="flex w-64 flex-col border-r border-border bg-card">
      {/* Logo e titulo */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-6">
        <Dumbbell className="h-6 w-6 text-primary" />
        <span className="text-lg font-semibold text-foreground">Sistema Academia</span>
      </div>

      {/* Menu de navegacao */}
      <nav className="flex-1 space-y-1 p-4">
        {menuItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Rodape com usuario e logout */}
      <div className="border-t border-border p-4">
        <div className="mb-2 px-3">
          <p className="text-sm font-medium text-foreground">{user?.name}</p>
          <p className="text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-5 w-5" />
          Sair
        </button>
      </div>
    </aside>
  )
}
