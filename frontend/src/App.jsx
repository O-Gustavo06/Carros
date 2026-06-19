import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import {
  ChevronRight,
  Wrench,
  LayoutDashboard,
  Car,
  Users,
  ClipboardList,
  CalendarDays,
  Wallet,
  FileText,
  Package,
  ShoppingCart,
  ClipboardCheck
} from 'lucide-react'

import Dashboard from './pages/Dashboard'
import Veiculos from './pages/Veiculos'
import VehicleHistory from './pages/VehicleHistory'
import Proprietarios from './pages/Proprietarios'
import OrdensServico from './pages/OrdensServico'
import OSImpressao from './pages/OSImpressao'
import Orcamentos from './pages/Orcamentos'
import Agendamentos from './pages/Agendamentos'
import Financeiro from './pages/Financeiro'
import Estoque from './pages/Estoque'
import Compras from './pages/Compras'
import Auditoria from './pages/Auditoria'

const NAV_GROUPS = [
  {
    label: 'Principal',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/agendamentos', icon: CalendarDays, label: 'Agendamentos' },
    ],
  },
  {
    label: 'Cadastros',
    items: [
      { to: '/proprietarios', icon: Users, label: 'Proprietários' },
      { to: '/veiculos', icon: Car, label: 'Veículos' },
    ],
  },
  {
    label: 'Serviços',
    items: [
      { to: '/orcamentos', icon: FileText, label: 'Orçamentos' },
      { to: '/ordens-servico', icon: ClipboardList, label: 'Ordens de Serviço' },
    ],
  },
  {
    label: 'Gestão',
    items: [
      { to: '/estoque', icon: Package, label: 'Estoque' },
      { to: '/compras', icon: ShoppingCart, label: 'Compras' },
      { to: '/financeiro', icon: Wallet, label: 'Financeiro' },
      { to: '/auditoria', icon: ClipboardCheck, label: 'Auditoria de Clientes' },
    ],
  },
]

function Sidebar() {
  return (
    <aside className="w-64 flex-shrink-0 bg-gray-900 flex flex-col min-h-screen">
      <div className="px-6 py-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg">
            <Wrench size={18} className="text-white" />
          </div>

          <div>
            <p className="text-white font-bold text-base leading-none">
              Oficina J.E.F
            </p>
            <p className="text-gray-500 text-xs mt-0.5">
              Sistema da Oficina
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-600 px-3 mb-2">
              {group.label}
            </p>

            <div className="space-y-0.5">
              {group.items.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                      isActive
                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={17}
                        className={
                          isActive
                            ? 'text-white'
                            : 'text-gray-500 group-hover:text-gray-300'
                        }
                      />

                      <span className="flex-1">{label}</span>

                      {isActive && (
                        <ChevronRight
                          size={14}
                          className="text-white/60"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-6 py-4 border-t border-gray-800">
        <p className="text-xs text-gray-600 text-center">
          v1.0 · {new Date().getFullYear()}
        </p>
      </div>
    </aside>
  )
}

function WithSidebar({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Sem sidebar */}
      <Route
        path="/ordens-servico/:id/imprimir"
        element={<OSImpressao />}
      />

      {/* Com sidebar */}
      <Route
        path="/"
        element={
          <WithSidebar>
            <Dashboard />
          </WithSidebar>
        }
      />

      <Route
        path="/proprietarios"
        element={
          <WithSidebar>
            <Proprietarios />
          </WithSidebar>
        }
      />

      <Route
        path="/veiculos"
        element={
          <WithSidebar>
            <Veiculos />
          </WithSidebar>
        }
      />

      <Route
        path="/veiculos/:id/historico"
        element={
          <WithSidebar>
            <VehicleHistory />
          </WithSidebar>
        }
      />

      <Route
        path="/ordens-servico"
        element={
          <WithSidebar>
            <OrdensServico />
          </WithSidebar>
        }
      />

      <Route
        path="/orcamentos"
        element={
          <WithSidebar>
            <Orcamentos />
          </WithSidebar>
        }
      />

      <Route
        path="/agendamentos"
        element={
          <WithSidebar>
            <Agendamentos />
          </WithSidebar>
        }
      />

      <Route
        path="/estoque"
        element={
          <WithSidebar>
            <Estoque />
          </WithSidebar>
        }
      />

      <Route
        path="/compras"
        element={
          <WithSidebar>
            <Compras />
          </WithSidebar>
        }
      />

      <Route
        path="/financeiro"
        element={
          <WithSidebar>
            <Financeiro />
          </WithSidebar>
        }
      />

      <Route
        path="/auditoria"
        element={
          <WithSidebar>
            <Auditoria />
          </WithSidebar>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}