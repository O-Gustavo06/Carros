import { NavLink } from 'react-router-dom'
import { Car, ClipboardList, Users, LayoutDashboard, Wrench, BookOpen } from 'lucide-react'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/veiculos', icon: Car, label: 'Veículos' },
  { to: '/proprietarios', icon: Users, label: 'Proprietários' },
  { to: '/ordens', icon: ClipboardList, label: 'Ordens de Serviço' },
  { to: '/catalogo', icon: BookOpen, label: 'Catálogo de Peças' },
]

export default function Sidebar() {
  return (
    <aside className="w-60 min-h-screen bg-gray-900 text-white flex flex-col">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-700">
        <Wrench className="text-orange-400" size={24} />
        <span className="text-lg font-bold tracking-tight">Oficina Pro</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-orange-500 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-6 py-4 border-t border-gray-700 text-xs text-gray-500">
        Oficina Pro v1.0
      </div>
    </aside>
  )
}
