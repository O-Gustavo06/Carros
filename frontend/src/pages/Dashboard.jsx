import { useQuery } from '@tanstack/react-query'
import {
  Car, ClipboardList, Users, TrendingUp, TrendingDown,
  CheckCircle2, Clock, AlertCircle, Wrench, Package,
  DollarSign, ArrowUpRight, ArrowDownRight, AlertTriangle
} from 'lucide-react'
import { dashboardApi } from '../services'
import { formatCurrency } from '../lib/utils'
import { PageSpinner } from '../components/Feedback'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const MONTHS_SHORT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']

const STATUS_PIE_COLORS = {
  'Aberta':       '#3b82f6',
  'Em andamento': '#f59e0b',
  'Concluída':    '#22c55e',
  'Cancelada':    '#ef4444',
}

function StatCard({ icon: Icon, label, value, sub, color, light, trend }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${light}`}>
          <Icon size={20} className={color} />
        </div>
        {trend !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
            trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
          }`}>
            {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-sm text-gray-500 mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 shadow-lg rounded-xl px-4 py-3 text-sm">
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-medium" style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

const STATUS_BADGE = {
  'Concluída':    { icon: CheckCircle2, bg: 'bg-green-50',  text: 'text-green-700',  ring: 'ring-green-200' },
  'Em andamento': { icon: Clock,        bg: 'bg-yellow-50', text: 'text-yellow-700', ring: 'ring-yellow-200' },
  'Aberta':       { icon: AlertCircle,  bg: 'bg-blue-50',   text: 'text-blue-700',   ring: 'ring-blue-200' },
  'Cancelada':    { icon: Wrench,       bg: 'bg-red-50',    text: 'text-red-600',    ring: 'ring-red-200' },
}
function StatusBadge({ status }) {
  const cfg = STATUS_BADGE[status] ?? STATUS_BADGE['Aberta']
  const Icon = cfg.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${cfg.bg} ${cfg.text} ${cfg.ring}`}>
      <Icon size={11} />{status}
    </span>
  )
}

export default function Dashboard() {
  const { data: d, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.get().then(r => r.data),
    refetchInterval: 60_000, // atualiza a cada 1 min
  })

  if (isLoading) return <PageSpinner />

  const pieData = [
    { name: 'Aberta',       value: d?.os_abertas    ?? 0 },
    { name: 'Em andamento', value: d?.os_andamento  ?? 0 },
    { name: 'Concluída',    value: d?.os_concluidas ?? 0 },
    { name: 'Cancelada',    value: d?.os_canceladas ?? 0 },
  ].filter(p => p.value > 0)

  const chartMeses = (d?.chart_meses ?? []).map((m, i) => ({
    mes: MONTHS_SHORT[i],
    receita: m.receita,
    despesa: m.despesa,
    lucro: m.receita - m.despesa,
  }))

  const alertas = d?.alertas_estoque ?? []

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
        <p className="text-sm text-gray-400 mt-0.5">Visão geral da oficina — dados em tempo real</p>
      </div>

      {/* Alertas de estoque */}
      {alertas.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-amber-600" />
            <p className="text-sm font-semibold text-amber-800">
              {d.estoque_zerado > 0 && `${d.estoque_zerado} produto(s) sem estoque`}
              {d.estoque_zerado > 0 && d.estoque_baixo > 0 && ' · '}
              {d.estoque_baixo > 0 && `${d.estoque_baixo} produto(s) com estoque baixo`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {alertas.map(a => (
              <span key={a.id} className={`text-xs px-3 py-1 rounded-full font-medium border ${
                a.estoque === 0
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-yellow-50 text-yellow-700 border-yellow-200'
              }`}>
                {a.nome} <strong>({a.estoque}/{a.minimo})</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Cards principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Car}          label="Veículos"      value={d?.veiculos ?? 0}       sub="cadastrados"       color="text-blue-600"   light="bg-blue-50"   />
        <StatCard icon={Users}        label="Clientes"      value={d?.clientes ?? 0}       sub="proprietários"     color="text-purple-600" light="bg-purple-50" />
        <StatCard icon={ClipboardList} label="OS abertas"   value={d?.os_abertas ?? 0}     sub={`${d?.os_andamento ?? 0} em andamento`} color="text-orange-500" light="bg-orange-50" />
        <StatCard icon={Package}      label="Itens estoque" value={d?.estoque_total ?? 0}   sub={`${d?.estoque_zerado ?? 0} zerado · ${d?.estoque_baixo ?? 0} baixo`} color="text-teal-600" light="bg-teal-50" />
      </div>

      {/* Cards financeiros */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatCard icon={TrendingUp}   label="Receita do mês"  value={formatCurrency(d?.receita_mes ?? 0)}  sub="OS concluídas"        color="text-green-600"  light="bg-green-50"  />
        <StatCard icon={TrendingDown} label="Despesas do mês" value={formatCurrency(d?.despesa_mes ?? 0)}  sub="compras de peças"     color="text-red-500"    light="bg-red-50"    />
        <StatCard icon={DollarSign}   label="Lucro bruto"     value={formatCurrency(d?.lucro_mes ?? 0)}    sub="receita − despesas"   color={d?.lucro_mes >= 0 ? 'text-emerald-600' : 'text-red-600'} light={d?.lucro_mes >= 0 ? 'bg-emerald-50' : 'bg-red-50'} />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Receita/Despesa mensal */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Receitas e Despesas — {new Date().getFullYear()}</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartMeses} barSize={10}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={54} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
              <Bar dataKey="receita" name="Receita" fill="#22c55e" radius={[4,4,0,0]} />
              <Bar dataKey="despesa" name="Despesa" fill="#f87171" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pizza OS */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">OS por status</h2>
          {pieData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">Nenhuma OS ainda.</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="45%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={STATUS_PIE_COLORS[entry.name] ?? '#f97316'} />
                  ))}
                </Pie>
                <Legend iconType="circle" iconSize={8} formatter={v => <span className="text-xs text-gray-600">{v}</span>} />
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Últimas OS */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Últimas ordens de serviço</h2>
          <span className="text-xs text-gray-400">{d?.os_total ?? 0} total</span>
        </div>
        {(d?.os_recentes ?? []).length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">Nenhuma ordem cadastrada ainda.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-50">
                  <th className="px-6 py-3">Nº</th>
                  <th className="px-6 py-3">Veículo</th>
                  <th className="px-6 py-3">Cliente</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(d.os_recentes).map((os, i) => (
                  <tr key={os.id} className={`border-b border-gray-50 hover:bg-orange-50/40 transition-colors ${i === d.os_recentes.length - 1 ? 'border-b-0' : ''}`}>
                    <td className="px-6 py-4 font-mono text-gray-400 text-xs">#{os.id}</td>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-gray-900 text-xs">{os.vehicle_plate}</span>
                      <span className="text-gray-400 ml-2 text-xs">{os.vehicle_label}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{os.client_name}</td>
                    <td className="px-6 py-4"><StatusBadge status={os.status} /></td>
                    <td className="px-6 py-4 text-right font-bold text-gray-900">{formatCurrency(os.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
