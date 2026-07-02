import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Plus, Pencil, Trash2, Eye, Search, X, ArrowRightCircle,
  ClipboardList, CheckCircle2, Clock, XCircle
} from 'lucide-react'
import { orcamentoApi, vehicleApi, serviceOrderApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency, formatDateTime, formatPlate, PAYMENT_OPTIONS, ITEM_TYPE_OPTIONS } from '../lib/utils'

// ── Status do orçamento ───────────────────────────────────────────────────────
const STATUS_ORCAMENTO = ['Pendente', 'Aprovado', 'Recusado', 'Convertido']

const STATUS_CFG = {
  'Pendente':   { icon: Clock,          cls: 'bg-yellow-50 text-yellow-700 ring-yellow-200' },
  'Aprovado':   { icon: CheckCircle2,   cls: 'bg-green-50  text-green-700  ring-green-200' },
  'Recusado':   { icon: XCircle,        cls: 'bg-red-50    text-red-600    ring-red-200'   },
  'Convertido': { icon: ClipboardList,  cls: 'bg-purple-50 text-purple-700 ring-purple-200' },
}

function StatusChip({ status }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG['Pendente']
  const Icon = cfg.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${cfg.cls}`}>
      <Icon size={11} />{status}
    </span>
  )
}

// ── Form de orçamento ─────────────────────────────────────────────────────────
function OrcamentoForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues })
  const [plateSearch, setPlateSearch]   = useState('')
  const [vehicleResults, setVehicleResults] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(defaultValues?.vehicle ?? null)

  useEffect(() => {
    setValue('vehicle_id', selectedVehicle?.id ?? defaultValues?.vehicle_id ?? '')
  }, [selectedVehicle, defaultValues?.vehicle_id, setValue])

  async function searchVehicle() {
    if (!plateSearch.trim()) return
    try {
      const res = await vehicleApi.list({ plate: plateSearch.toUpperCase() })
      setVehicleResults(res.data?.data ?? [])
    } catch { toast.error('Erro ao buscar veículo') }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Veículo */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Veículo</p>
        {selectedVehicle ? (
          <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <div>
              <p className="font-bold text-gray-900 font-mono text-sm">{formatPlate(selectedVehicle.plate)}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {selectedVehicle.brand} {selectedVehicle.model} — {selectedVehicle.owner?.name}
              </p>
            </div>
            <button type="button" onClick={() => setSelectedVehicle(null)}
              className="text-xs text-orange-600 hover:text-orange-800 font-semibold">Trocar</button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={plateSearch}
                onChange={e => setPlateSearch(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), searchVehicle())}
                placeholder="Buscar pela placa..."
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
              />
              <Button type="button" size="sm" onClick={searchVehicle}>Buscar</Button>
            </div>
            {vehicleResults.length > 0 && (
              <div className="border border-gray-100 rounded-xl divide-y bg-white shadow-sm overflow-hidden">
                {vehicleResults.map(v => (
                  <button key={v.id} type="button"
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 transition-colors"
                    onClick={() => { setSelectedVehicle(v); setVehicleResults([]) }}>
                    <span className="font-mono font-bold">{formatPlate(v.plate)}</span>
                    <span className="text-gray-500 ml-2">{v.brand} {v.model}</span>
                    <span className="text-gray-400 ml-1 text-xs">({v.owner?.name})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <input type="hidden" {...register('vehicle_id', { required: true })} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input label="Descrição / Problema relatado" {...register('diagnosis')} />
        </div>
        <div className="col-span-2">
          <Input label="Observações" {...register('notes')} />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Status</label>
          <select {...register('status')}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50">
            {STATUS_ORCAMENTO.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <Select label="Forma de pagamento" options={PAYMENT_OPTIONS} placeholder="A definir"
          {...register('payment_method')} />
        <div>
          <Input
            label="Valor do orçamento (R$)"
            type="number"
            step="0.01"
            min="0"
            placeholder="0,00"
            {...register('valor_total', { min: 0, valueAsNumber: true })}
          />
        </div>
        <div>
          <Input label="Validade do orçamento" type="date" {...register('validade')} />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar orçamento'}
        </Button>
      </div>
    </form>
  )
}

// ── Painel de itens do orçamento ──────────────────────────────────────────────
function ItensOrcamento({ orc, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, reset } = useForm()
  const navigate = useNavigate()

  const { data: detail } = useQuery({
    queryKey: ['orcamento', String(orc.id)],
    queryFn: () => orcamentoApi.get(orc.id).then(r => r.data),
  })

  const items = detail?.items ?? orc.items ?? []
  const total = detail?.total ?? orc.total ?? 0

  function normalizeItem(data) {
    return {
      ...data,
      quantity:   Number(String(data.quantity   ?? '').replace(',', '.')),
      unit_price: Number(String(data.unit_price ?? '').replace(',', '.')),
    }
  }

  const addItem = useMutation({
    mutationFn: data => orcamentoApi.addItem(orc.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orcamento', String(orc.id)] })
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      reset()
      toast.success('Item adicionado!')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro'),
  })

  const removeItem = useMutation({
    mutationFn: itemId => orcamentoApi.removeItem(orc.id, itemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orcamento', String(orc.id)] })
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      toast.success('Item removido.')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro'),
  })

  const converter = useMutation({
    mutationFn: () => orcamentoApi.converter(orc.id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success('Orçamento convertido em OS!')
      onClose()
      // Navega para a OS criada se o backend retornar o id
      const osId = res?.data?.service_order_id ?? res?.data?.id
      if (osId) navigate(`/ordens-servico`)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao converter'),
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 pb-1">
        <span className="font-mono font-bold text-orange-500">#{orc.id}</span>
        <span className="text-gray-400">—</span>
        <span className="font-bold text-gray-800">{formatPlate(orc.vehicle?.plate)}</span>
        <span className="text-sm text-gray-500">{orc.vehicle?.brand} {orc.vehicle?.model}</span>
        <StatusChip status={orc.status} />
      </div>

      {/* Adicionar item */}
      <form onSubmit={handleSubmit(d => addItem.mutate(normalizeItem(d)))}
        className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Adicionar item</p>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Tipo" options={ITEM_TYPE_OPTIONS} required
            {...register('type', { required: true })} />
          <Input label="Qtd" type="number" step="0.01" defaultValue="1" required
            {...register('quantity', { required: true, min: 0.01 })} />
          <div className="col-span-2">
            <Input label="Descrição" required {...register('description', { required: true })} />
          </div>
          <Input label="Valor unitário (R$)" type="number" step="0.01" required
            {...register('unit_price', { required: true, min: 0 })} />
        </div>
        <Button type="submit" size="sm" disabled={addItem.isPending}>
          <Plus size={14} /> Adicionar
        </Button>
      </form>

      {/* Lista de itens */}
      <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 uppercase tracking-wide bg-gray-50 border-b">
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Descrição</th>
              <th className="px-4 py-3 text-right">Qtd</th>
              <th className="px-4 py-3 text-right">Unit.</th>
              <th className="px-4 py-3 text-right">Subtotal</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400 text-sm">Nenhum item ainda.</td></tr>
            )}
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    item.type === 'Peça' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                  }`}>{item.type}</span>
                </td>
                <td className="px-4 py-3 text-gray-700">{item.description}</td>
                <td className="px-4 py-3 text-right text-gray-500">{item.quantity}</td>
                <td className="px-4 py-3 text-right text-gray-500">{formatCurrency(item.unit_price)}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => removeItem.mutate(item.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                    <X size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50">
              <td colSpan={4} className="px-4 py-3 text-right font-semibold text-gray-700 text-sm">Total estimado</td>
              <td className="px-4 py-3 text-right font-bold text-gray-900 text-base">{formatCurrency(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Botão converter */}
      {orc.status !== 'Convertido' && orc.status !== 'Recusado' && (
        <div className="flex justify-end pt-2 border-t border-gray-100">
          <button
            onClick={() => {
              if (confirm('Converter este orçamento em Ordem de Serviço?')) {
                converter.mutate()
              }
            }}
            disabled={converter.isPending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
          >
            <ArrowRightCircle size={16} />
            {converter.isPending ? 'Convertendo...' : 'Converter em OS'}
          </button>
        </div>
      )}
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Orcamentos() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [search, setSearch]         = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal]           = useState(null)
  const [itensModal, setItensModal] = useState(null)

  const converter = useMutation({
    mutationFn: id => orcamentoApi.converter(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success('Orçamento convertido em OS!')
      navigate('/ordens-servico')
    },
    onError: e => toast.error(e?.response?.data?.message ?? e?.userMessage ?? 'Erro ao converter'),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['orcamentos', { search, status: filterStatus || undefined }],
    queryFn: () => orcamentoApi.list({ search, status: filterStatus || undefined }).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form =>
      modal?.data?.id ? orcamentoApi.update(modal.data.id, form) : orcamentoApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      toast.success(modal?.data?.id ? 'Orçamento atualizado!' : 'Orçamento criado!')
      setModal(null)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao salvar'),
  })

  const remove = useMutation({
    mutationFn: id => orcamentoApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      toast.success('Orçamento removido.')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao remover'),
  })

  const orcamentos = data?.data ?? []

  return (
    <div>
      <PageHeader
        title="Orçamentos"
        description="Propostas de serviço antes de virar OS"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Novo orçamento
          </Button>
        }
      />

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Filtros */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
            placeholder="Buscar por placa ou cliente..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="text-sm outline-none text-gray-500 bg-transparent cursor-pointer border-l border-gray-100 pl-3"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="">Todos os status</option>
            {STATUS_ORCAMENTO.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {isLoading ? <PageSpinner /> : orcamentos.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <th className="px-6 py-3">Nº</th>
                  <th className="px-6 py-3">Veículo</th>
                  <th className="px-6 py-3">Cliente</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Criado em</th>
                  <th className="px-6 py-3">Validade</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {orcamentos.map((orc, i) => (
                  <tr key={orc.id}
                    className={`border-b border-gray-50 hover:bg-orange-50/40 transition-colors ${i === orcamentos.length - 1 ? 'border-b-0' : ''}`}>
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">#{orc.id}</td>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-gray-900 text-xs bg-gray-100 px-2 py-0.5 rounded">
                        {formatPlate(orc.vehicle?.plate)}
                      </span>
                      <span className="text-gray-400 ml-2 text-xs">
                        {orc.vehicle?.brand} {orc.vehicle?.model}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{orc.vehicle?.owner?.name}</td>
                    <td className="px-6 py-4"><StatusChip status={orc.status} /></td>
                    <td className="px-6 py-4 text-gray-400 text-xs">{formatDateTime(orc.created_at)}</td>
                    <td className="px-6 py-4 text-xs">
                      {orc.validade ? (
                        <span className={new Date(orc.validade) < new Date() ? 'text-red-500 font-semibold' : 'text-gray-500'}>
                          {new Date(orc.validade).toLocaleDateString('pt-BR')}
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-gray-900">{formatCurrency(orc.total)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button title="Ver itens" onClick={() => setItensModal(orc)}
                          className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                          <Eye size={14} />
                        </button>
                        <button title="Editar" onClick={() => setModal({ mode: 'edit', data: orc })}
                          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
                          <Pencil size={14} />
                        </button>
                        {orc.status !== 'Convertido' && orc.status !== 'Recusado' && (
                          <button
                            title="Converter em Ordem de Serviço"
                            onClick={() => {
                              if (confirm('Converter este orçamento em Ordem de Serviço?')) {
                                converter.mutate(orc.id)
                              }
                            }}
                            disabled={converter.isPending}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-500 hover:text-white text-xs font-semibold border border-orange-200 hover:border-orange-500 transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            <ArrowRightCircle size={13} />
                            Criar OS
                          </button>
                        )}
                        <button title="Remover"
                          onClick={() => { if (confirm('Remover orçamento?')) remove.mutate(orc.id) }}
                          className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal form */}
      <Modal open={!!modal} title={modal?.data?.id ? 'Editar orçamento' : 'Novo orçamento'}
        onClose={() => setModal(null)} size="lg">
        {modal && (
          <OrcamentoForm
            defaultValues={modal.data}
            onSubmit={d => save.mutate(d)}
            loading={save.isPending}
          />
        )}
      </Modal>

      {/* Modal itens */}
      <Modal open={!!itensModal} title="Itens do orçamento"
        onClose={() => setItensModal(null)} size="xl">
        {itensModal && (
          <ItensOrcamento orc={itensModal} onClose={() => setItensModal(null)} />
        )}
      </Modal>
    </div>
  )
}