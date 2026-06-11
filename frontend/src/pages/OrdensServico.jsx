import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Eye, Search } from 'lucide-react'
import { serviceOrderApi, vehicleApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency, formatDateTime, formatPlate, STATUS_COLORS, STATUS_OPTIONS, PAYMENT_OPTIONS, ITEM_TYPE_OPTIONS } from '../lib/utils'

function OrderForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues })
  const [plateSearch, setPlateSearch] = useState('')
  const [vehicleResults, setVehicleResults] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(defaultValues?.vehicle ?? null)

  async function searchVehicle() {
    if (!plateSearch.trim()) return
    try {
      const res = await vehicleApi.list({ plate: plateSearch.toUpperCase() })
      setVehicleResults(res.data?.data ?? [])
    } catch { toast.error('Erro ao buscar veículo') }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Busca por placa */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Veículo</p>
        {selectedVehicle ? (
          <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3 border">
            <div>
              <p className="font-semibold text-gray-900">{formatPlate(selectedVehicle.plate)}</p>
              <p className="text-sm text-gray-500">{selectedVehicle.brand} {selectedVehicle.model} {selectedVehicle.year} — {selectedVehicle.owner?.name}</p>
            </div>
            <button type="button" className="text-xs text-orange-500 hover:underline"
              onClick={() => setSelectedVehicle(null)}>Trocar</button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <input
                value={plateSearch}
                onChange={(e) => setPlateSearch(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchVehicle())}
                placeholder="Digite a placa..."
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <Button type="button" size="sm" onClick={searchVehicle}>Buscar</Button>
            </div>
            {vehicleResults.length > 0 && (
              <div className="border rounded-lg divide-y mt-1 bg-white">
                {vehicleResults.map((v) => (
                  <button key={v.id} type="button"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-orange-50"
                    onClick={() => { setSelectedVehicle(v); setVehicleResults([]) }}>
                    <span className="font-mono font-bold">{formatPlate(v.plate)}</span> — {v.brand} {v.model} ({v.owner?.name})
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <input type="hidden" value={selectedVehicle?.id ?? defaultValues?.vehicle_id ?? ''}
          {...register('vehicle_id', { required: true })} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="Kilometragem na entrada" type="number"
          {...register('mileage_at_entry', { min: 0 })} />
        <Select label="Status" options={STATUS_OPTIONS}
          {...register('status')} />
        <div className="col-span-2">
          <Input label="Diagnóstico / Reclamação do cliente"
            {...register('diagnosis')} />
        </div>
        <div className="col-span-2">
          <Input label="Observações internas"
            {...register('notes')} />
        </div>
        <Select label="Forma de pagamento" options={PAYMENT_OPTIONS} placeholder="A definir"
          {...register('payment_method')} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}

function ItemsPanel({ order, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const addItem = useMutation({
    mutationFn: (data) => serviceOrderApi.addItem(order.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      qc.invalidateQueries({ queryKey: ['service-order', String(order.id)] })
      reset()
      toast.success('Item adicionado!')
    },
    onError: (e) => toast.error(e.userMessage),
  })

  const removeItem = useMutation({
    mutationFn: (itemId) => serviceOrderApi.removeItem(order.id, itemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      qc.invalidateQueries({ queryKey: ['service-order', String(order.id)] })
      toast.success('Item removido.')
    },
    onError: (e) => toast.error(e.userMessage),
  })

  const { data: orderDetail } = useQuery({
    queryKey: ['service-order', String(order.id)],
    queryFn: () => serviceOrderApi.get(order.id).then((r) => r.data),
  })

  const items = orderDetail?.items ?? order.items ?? []
  const total = orderDetail?.total ?? order.total ?? 0

  return (
    <div className="space-y-5">
      <div className="text-sm text-gray-500">
        OS #{order.id} — <span className="font-mono font-bold text-gray-800">{formatPlate(order.vehicle?.plate)}</span>
        {' '}{order.vehicle?.brand} {order.vehicle?.model}
      </div>

      {/* Adicionar item */}
      <form onSubmit={handleSubmit((d) => addItem.mutate(d))} className="bg-gray-50 rounded-lg p-4 space-y-3">
        <p className="text-sm font-medium text-gray-700">Adicionar item</p>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Tipo" options={ITEM_TYPE_OPTIONS} required error={errors.type?.message}
            {...register('type', { required: true })} />
          <Input label="Qtd" type="number" step="0.01" defaultValue="1" required
            error={errors.quantity?.message}
            {...register('quantity', { required: true, min: 0.01 })} />
          <div className="col-span-2">
            <Input label="Descrição" required error={errors.description?.message}
              {...register('description', { required: true })} />
          </div>
          <Input label="Valor unitário (R$)" type="number" step="0.01" required
            error={errors.unit_price?.message}
            {...register('unit_price', { required: true, min: 0 })} />
        </div>
        <Button type="submit" size="sm" disabled={addItem.isPending}>
          <Plus size={14} /> Adicionar
        </Button>
      </form>

      {/* Lista de itens */}
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left bg-gray-50 text-gray-500 border-b">
              <th className="px-4 py-2">Tipo</th>
              <th className="px-4 py-2">Descrição</th>
              <th className="px-4 py-2 text-right">Qtd</th>
              <th className="px-4 py-2 text-right">Unit.</th>
              <th className="px-4 py-2 text-right">Subtotal</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">Nenhum item ainda.</td></tr>
            )}
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    item.type === 'Peça' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                  }`}>{item.type}</span>
                </td>
                <td className="px-4 py-2">{item.description}</td>
                <td className="px-4 py-2 text-right">{item.quantity}</td>
                <td className="px-4 py-2 text-right">{formatCurrency(item.unit_price)}</td>
                <td className="px-4 py-2 text-right font-medium">{formatCurrency(item.subtotal)}</td>
                <td className="px-4 py-2">
                  <Button size="sm" variant="danger"
                    onClick={() => removeItem.mutate(item.id)}>
                    <Trash2 size={12} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t bg-gray-50">
              <td colSpan={4} className="px-4 py-2 text-right font-semibold text-gray-700">Total</td>
              <td className="px-4 py-2 text-right font-bold text-gray-900">{formatCurrency(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export default function OrdensServico() {
  const qc = useQueryClient()
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState(null)
  const [itemsModal, setItemsModal] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['service-orders', { status: filterStatus || undefined }],
    queryFn: () => serviceOrderApi.list(filterStatus ? { status: filterStatus } : {}).then((r) => r.data),
  })

  const save = useMutation({
    mutationFn: (form) =>
      modal.data?.id ? serviceOrderApi.update(modal.data.id, form) : serviceOrderApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success(modal.data?.id ? 'OS atualizada!' : 'OS criada!')
      setModal(null)
    },
    onError: (e) => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: (id) => serviceOrderApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success('OS removida.')
    },
    onError: (e) => toast.error(e.userMessage),
  })

  return (
    <div>
      <PageHeader
        title="Ordens de Serviço"
        description="Controle de serviços e peças"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Nova OS
          </Button>
        }
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-4 py-3 border-b flex items-center gap-3">
          <Search size={16} className="text-gray-400" />
          <select
            className="text-sm outline-none text-gray-600"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Todos os status</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {isLoading ? <PageSpinner /> : data?.data?.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="px-6 py-3 font-medium">Nº</th>
                <th className="px-6 py-3 font-medium">Veículo</th>
                <th className="px-6 py-3 font-medium">Proprietário</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Abertura</th>
                <th className="px-6 py-3 font-medium text-right">Total</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data?.data?.map((os) => (
                <tr key={os.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-gray-500">#{os.id}</td>
                  <td className="px-6 py-3 font-medium">
                    {formatPlate(os.vehicle?.plate)}
                    <span className="text-gray-400 ml-1 font-normal">{os.vehicle?.brand} {os.vehicle?.model}</span>
                  </td>
                  <td className="px-6 py-3">{os.vehicle?.owner?.name}</td>
                  <td className="px-6 py-3">
                    <Badge label={os.status} className={STATUS_COLORS[os.status]} />
                  </td>
                  <td className="px-6 py-3 text-gray-500">{formatDateTime(os.opened_at)}</td>
                  <td className="px-6 py-3 text-right font-semibold">{formatCurrency(os.total)}</td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <Button size="sm" variant="ghost" title="Itens da OS"
                        onClick={() => setItemsModal(os)}>
                        <Eye size={14} />
                      </Button>
                      <Button size="sm" variant="ghost"
                        onClick={() => setModal({ mode: 'edit', data: os })}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" variant="danger"
                        onClick={() => { if (confirm('Remover OS?')) remove.mutate(os.id) }}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={!!modal} title={modal?.data?.id ? 'Editar OS' : 'Nova Ordem de Serviço'}
        onClose={() => setModal(null)} size="lg">
        {modal && (
          <OrderForm
            defaultValues={modal.data}
            onSubmit={(data) => save.mutate(data)}
            loading={save.isPending}
          />
        )}
      </Modal>

      <Modal open={!!itemsModal} title="Itens da Ordem de Serviço"
        onClose={() => setItemsModal(null)} size="xl">
        {itemsModal && <ItemsPanel order={itemsModal} onClose={() => setItemsModal(null)} />}
      </Modal>
    </div>
  )
}
