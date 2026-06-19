import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Car, User, MapPin, Fuel, Gauge, CheckCircle2, Clock, AlertCircle, Wrench, Receipt } from 'lucide-react'
import { vehicleApi } from '../services'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { PageSpinner } from '../components/Feedback'
import { formatCurrency, formatDate, formatDateTime, formatMileage, formatPlate, STATUS_COLORS } from '../lib/utils'

const STATUS_CFG = {
  'Concluída':    { icon: CheckCircle2, cls: 'bg-green-50 text-green-700 ring-green-200' },
  'Em andamento': { icon: Clock,        cls: 'bg-yellow-50 text-yellow-700 ring-yellow-200' },
  'Aberta':       { icon: AlertCircle,  cls: 'bg-blue-50 text-blue-700 ring-blue-200' },
  'Cancelada':    { icon: Wrench,       cls: 'bg-red-50 text-red-600 ring-red-200' },
}

function StatusChip({ status }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG['Aberta']
  const Icon = cfg.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${cfg.cls}`}>
      <Icon size={11} />{status}
    </span>
  )
}

function InfoItem({ icon: Icon, label, value, sub }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={16} className="text-orange-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">{label}</p>
        <p className="font-semibold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function VehicleHistory() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['vehicle-history', id],
    queryFn: () => vehicleApi.history(id).then(r => r.data),
  })

  if (isLoading) return <PageSpinner />

  const { vehicle, service_orders, total_spent } = data ?? {}

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/veiculos')}
          className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 leading-none">
            Histórico —{' '}
            <span className="font-mono text-orange-500">{formatPlate(vehicle?.plate)}</span>
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {vehicle?.brand} {vehicle?.model} {vehicle?.year}
          </p>
        </div>
      </div>

      {/* Card do veículo */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <InfoItem icon={Car}   label="Veículo"    value={`${vehicle?.brand} ${vehicle?.model}`} sub={`Ano ${vehicle?.year}`} />
          <InfoItem icon={Fuel}  label="Combustível" value={vehicle?.fuel} />
          <InfoItem icon={Gauge} label="Km atual"   value={formatMileage(vehicle?.mileage)} />
          <InfoItem icon={User}  label="Proprietário" value={vehicle?.owner?.name} sub={vehicle?.owner?.phone} />
          <InfoItem icon={MapPin} label="Endereço"  value={`${vehicle?.owner?.street}, ${vehicle?.owner?.number}`} sub={vehicle?.owner?.neighborhood} />
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Receipt size={16} className="text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Total gasto</p>
              <p className="font-bold text-green-600 text-xl mt-0.5">{formatCurrency(total_spent)}</p>
              <p className="text-xs text-gray-400">{service_orders?.length ?? 0} ordens</p>
            </div>
          </div>
        </div>
      </div>

      {/* FIPE */}
      {vehicle?.fipe_price && (
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-sm font-semibold text-white/90">Valor FIPE</p>
            <p className="text-xs text-white/60 mt-0.5">Referência: {formatDate(vehicle.fipe_ref_date)}</p>
          </div>
          <p className="text-3xl font-bold text-white">{formatCurrency(vehicle.fipe_price)}</p>
        </div>
      )}

      {/* Ordens */}
      <div className="space-y-4">
        <h2 className="font-semibold text-gray-800 text-base">
          Ordens de serviço
          <span className="ml-2 text-gray-400 font-normal text-sm">({service_orders?.length ?? 0})</span>
        </h2>

        {service_orders?.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center text-gray-400 text-sm">
            Nenhuma ordem de serviço registrada para este veículo.
          </div>
        )}

        {service_orders?.map(os => (
          <div key={os.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* OS header */}
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-gray-400 text-xs">#{os.id}</span>
                <StatusChip status={os.status} />
                <span className="text-xs text-gray-400">{formatDateTime(os.opened_at)}</span>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Total</p>
                <p className="font-bold text-gray-900">{formatCurrency(os.total)}</p>
              </div>
            </div>

            {os.diagnosis && (
              <div className="px-6 py-3 bg-gray-50 text-sm text-gray-600 border-b border-gray-100">
                <span className="font-semibold text-gray-700">Diagnóstico: </span>{os.diagnosis}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-50">
                    <th className="px-6 py-3 font-medium">Tipo</th>
                    <th className="px-6 py-3 font-medium">Descrição</th>
                    <th className="px-6 py-3 font-medium text-right">Qtd</th>
                    <th className="px-6 py-3 font-medium text-right">Unit.</th>
                    <th className="px-6 py-3 font-medium text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {os.items?.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50/60">
                      <td className="px-6 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          item.type === 'Peça' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                        }`}>{item.type}</span>
                      </td>
                      <td className="px-6 py-3 text-gray-700">{item.description}</td>
                      <td className="px-6 py-3 text-right text-gray-500">{item.quantity}</td>
                      <td className="px-6 py-3 text-right text-gray-500">{formatCurrency(item.unit_price)}</td>
                      <td className="px-6 py-3 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(os.payment_method || os.closed_at) && (
              <div className="px-6 py-3 border-t border-gray-50 bg-gray-50/60 text-xs text-gray-500 flex justify-between">
                {os.payment_method && <span>Pagamento: <strong className="text-gray-700">{os.payment_method}</strong></span>}
                {os.closed_at && <span>Concluída em: {formatDateTime(os.closed_at)}</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}