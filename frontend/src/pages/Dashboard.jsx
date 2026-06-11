import { useQuery } from '@tanstack/react-query'
import { Car, ClipboardList, Users, TrendingUp } from 'lucide-react'
import { vehicleApi, serviceOrderApi, ownerApi } from '../services'
import { formatCurrency } from '../lib/utils'
import { PageSpinner } from '../components/Feedback'

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: vehicles, isLoading: loadingV } = useQuery({
    queryKey: ['vehicles', { limit: 1 }],
    queryFn: () => vehicleApi.list({ limit: 1 }).then((r) => r.data),
  })

  const { data: owners, isLoading: loadingO } = useQuery({
    queryKey: ['owners', { limit: 1 }],
    queryFn: () => ownerApi.list({ limit: 1 }).then((r) => r.data),
  })

  const { data: orders, isLoading: loadingOS } = useQuery({
    queryKey: ['service-orders', { limit: 1 }],
    queryFn: () => serviceOrderApi.list({ limit: 1 }).then((r) => r.data),
  })

  const { data: ordersOpen } = useQuery({
    queryKey: ['service-orders', { status: 'Aberta', limit: 1 }],
    queryFn: () => serviceOrderApi.list({ status: 'Aberta', limit: 1 }).then((r) => r.data),
  })

  const { data: recentOrders, isLoading: loadingRecent } = useQuery({
    queryKey: ['service-orders', { limit: 5 }],
    queryFn: () => serviceOrderApi.list({ limit: 5 }).then((r) => r.data),
  })

  if (loadingV || loadingO || loadingOS) return <PageSpinner />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Visão geral da oficina</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Car} label="Veículos cadastrados" value={vehicles?.pagination?.total ?? 0} color="bg-blue-500" />
        <StatCard icon={Users} label="Proprietários" value={owners?.pagination?.total ?? 0} color="bg-purple-500" />
        <StatCard icon={ClipboardList} label="Ordens de serviço" value={orders?.pagination?.total ?? 0} color="bg-orange-500" />
        <StatCard icon={TrendingUp} label="OS em aberto" value={ordersOpen?.pagination?.total ?? 0} color="bg-green-500" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-800">Últimas ordens de serviço</h2>
        </div>
        {loadingRecent ? (
          <PageSpinner />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="px-6 py-3 font-medium">Nº</th>
                <th className="px-6 py-3 font-medium">Veículo</th>
                <th className="px-6 py-3 font-medium">Proprietário</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentOrders?.data?.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Nenhuma ordem cadastrada ainda.</td></tr>
              )}
              {recentOrders?.data?.map((os) => (
                <tr key={os.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-gray-600">#{os.id}</td>
                  <td className="px-6 py-3">{os.vehicle?.plate} — {os.vehicle?.brand} {os.vehicle?.model}</td>
                  <td className="px-6 py-3">{os.vehicle?.owner?.name}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      os.status === 'Concluída' ? 'bg-green-100 text-green-700' :
                      os.status === 'Em andamento' ? 'bg-yellow-100 text-yellow-700' :
                      os.status === 'Cancelada' ? 'bg-red-100 text-red-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>{os.status}</span>
                  </td>
                  <td className="px-6 py-3 text-right font-medium">{formatCurrency(os.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
