import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

/**
 * Layout principal do dashboard.
 * Sidebar fixa a esquerda com navegacao, area de conteudo a direita.
 * O conteudo de cada pagina e renderizado pelo Outlet do React Router.
 */
export function DashboardLayout(): JSX.Element {
  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar de navegacao */}
      <Sidebar />

      {/* Area de conteudo principal */}
      <main className="flex-1 overflow-auto">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
