import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Car, User, MapPin, Fuel, Gauge } from 'lucide-react'
import { vehicleApi } from '../services'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { PageSpinner } from '../components/Feedback'
import { formatCurrency, formatDate, formatDateTime, formatMileage, formatPlate, STATUS_COLORS } from '../lib/utils'

export default function VehicleHistory() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['vehicle-history', id],
    queryFn: () => vehicleApi.history(id).then((r) => r.data),
  })

  if (isLoading) return <PageSpinner />

  const { vehicle, service_orders, total_spent } = data ?? {}

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/veiculos')}>
          <ArrowLeft size={16} /> Voltar
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">
          Histórico — <span className="font-mono text-orange-500">{formatPlate(vehicle?.plate)}</span>
        </h1>
      </div>

      {/* Card do veículo */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="flex items-center gap-3">
          <Car size={18} className="text-orange-400" />
          <div>
            <p className="text-xs text-gray-400">Veículo</p>
            <p className="font-semibold">{vehicle?.brand} {vehicle?.model} {vehicle?.year}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Fuel size={18} className="text-orange-400" />
          <div>
            <p className="text-xs text-gray-400">Combustível</p>
            <p className="font-semibold">{vehicle?.fuel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Gauge size={18} className="text-orange-400" />
          <div>
            <p className="text-xs text-gray-400">Kilometragem atual</p>
            <p className="font-semibold">{formatMileage(vehicle?.mileage)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <User size={18} className="text-orange-400" />
          <div>
            <p className="text-xs text-gray-400">Proprietário</p>
            <p className="font-semibold">{vehicle?.owner?.name}</p>
            <p className="text-xs text-gray-500">{vehicle?.owner?.phone}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MapPin size={18} className="text-orange-400" />
          <div>
            <p className="text-xs text-gray-400">Endereço</p>
            <p className="text-sm">{vehicle?.owner?.street}, {vehicle?.owner?.number}</p>
            <p className="text-xs text-gray-500">{vehicle?.owner?.neighborhood}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-green-100 px-3 py-2 rounded-lg">
            <p className="text-xs text-green-700 font-medium">Total gasto</p>
            <p className="text-lg font-bold text-green-700">{formatCurrency(total_spent)}</p>
          </div>
        </div>
      </div>

      {/* Valor FIPE */}
      {vehicle?.fipe_price && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-orange-800">Valor FIPE</p>
            <p className="text-xs text-orange-600">Referência: {formatDate(vehicle.fipe_ref_date)}</p>
          </div>
          <p className="text-2xl font-bold text-orange-600">{formatCurrency(vehicle.fipe_price)}</p>
        </div>
      )}

      {/* Histórico de OS */}
      <div className="space-y-4">
        <h2 className="font-semibold text-gray-800">Ordens de serviço ({service_orders?.length ?? 0})</h2>
        {service_orders?.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 py-10 text-center text-gray-400 text-sm">
            Nenhuma ordem de serviço registrada para este veículo.
          </div>
        )}
        {service_orders?.map((os) => (
          <div key={os.id} className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-gray-500 text-sm">#{os.id}</span>
                <Badge label={os.status} className={STATUS_COLORS[os.status]} />
                <span className="text-sm text-gray-500">{formatDateTime(os.opened_at)}</span>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Total</p>
                <p className="font-bold text-gray-900">{formatCurrency(os.total)}</p>
              </div>
            </div>

            {os.diagnosis && (
              <div className="px-6 py-3 bg-gray-50 text-sm text-gray-600 border-b">
                <span className="font-medium">Diagnóstico: </span>{os.diagnosis}
              </div>
            )}

            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b">
                  <th className="px-6 py-2 font-medium">Tipo</th>
                  <th className="px-6 py-2 font-medium">Descrição</th>
                  <th className="px-6 py-2 font-medium text-right">Qtd</th>
                  <th className="px-6 py-2 font-medium text-right">Valor unit.</th>
                  <th className="px-6 py-2 font-medium text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {os.items?.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        item.type === 'Peça' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                      }`}>{item.type}</span>
                    </td>
                    <td className="px-6 py-2 text-gray-700">{item.description}</td>
                    <td className="px-6 py-2 text-right">{item.quantity}</td>
                    <td className="px-6 py-2 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="px-6 py-2 text-right font-medium">{formatCurrency(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {os.payment_method && (
              <div className="px-6 py-3 border-t text-sm text-gray-500 flex justify-between">
                <span>Pagamento: <strong>{os.payment_method}</strong></span>
                {os.closed_at && <span>Concluída em: {formatDateTime(os.closed_at)}</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
