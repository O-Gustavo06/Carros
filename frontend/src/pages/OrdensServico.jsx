import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, Printer, X, ChevronDown, CheckCircle2, Clock, AlertCircle, Wrench, Package, Info } from 'lucide-react'
import { serviceOrderApi, vehicleApi, estoqueApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency, formatDateTime, formatPlate, STATUS_COLORS, STATUS_OPTIONS, PAYMENT_OPTIONS, ITEM_TYPE_OPTIONS } from '../lib/utils'

// ── Impressão CSS ─────────────────────────────────────────────────────────────
const PRINT_STYLE = `
  @media print {
    body > * { display: none !important; }
    #os-print-root { display: block !important; }
  }
  #os-print-root {
    display: none;
    font-family: 'Helvetica Neue', Arial, sans-serif;
    color: #111;
    padding: 32px;
    max-width: 760px;
    margin: 0 auto;
  }
  #os-print-root h1 { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
  #os-print-root .sub { color: #555; font-size: 13px; }
  #os-print-root .divider { border: none; border-top: 1px solid #e5e7eb; margin: 16px 0; }
  #os-print-root .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin: 12px 0; }
  #os-print-root .label { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #6b7280; }
  #os-print-root .value { font-size: 14px; font-weight: 600; margin-top: 2px; }
  #os-print-root table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
  #os-print-root th { text-align: left; padding: 8px 10px; background: #f9fafb; font-size: 11px; text-transform: uppercase; letter-spacing:.05em; color:#6b7280; border-bottom: 1px solid #e5e7eb; }
  #os-print-root td { padding: 9px 10px; border-bottom: 1px solid #f3f4f6; }
  #os-print-root .total-row td { font-weight: 700; font-size: 15px; border-top: 2px solid #111; border-bottom: none; padding-top: 12px; }
  #os-print-root .badge { display:inline-block; padding: 2px 8px; border-radius: 999px; font-size:11px; font-weight:600; }
  #os-print-root .badge-peca   { background:#dbeafe; color:#1d4ed8; }
  #os-print-root .badge-serv   { background:#ede9fe; color:#6d28d9; }
  #os-print-root .footer { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  #os-print-root .sign-line { border-top: 1px solid #9ca3af; padding-top: 6px; font-size: 12px; color:#6b7280; margin-top: 32px; }
`

function injectPrintStyle() {
  if (document.getElementById('os-print-style')) return
  const s = document.createElement('style')
  s.id = 'os-print-style'
  s.textContent = PRINT_STYLE
  document.head.appendChild(s)
}

function PrintPreview({ order, onClose }) {
  const ref = useRef(null)
  injectPrintStyle()

  function handlePrint() {
    // Cria/reutiliza container diretamente no body para escapar do root do React
    let el = document.getElementById('os-print-root')
    if (!el) {
      el = document.createElement('div')
      el.id = 'os-print-root'
      document.body.appendChild(el)
    }
    el.innerHTML = ref.current.innerHTML
    window.print()
    el.innerHTML = ''
  }

  const items = order.items ?? []
  const total = order.total ?? 0

  return (
    <>
      <div className="space-y-5">
        {/* Preview visual */}
        <div ref={ref} className="border border-gray-200 rounded-xl p-6 bg-gray-50 text-sm space-y-4 font-sans">
          {/* Cabeçalho */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-bold text-gray-900">Ordem de Serviço</span>
                <span className="font-mono text-orange-500 font-bold">#{order.id}</span>
              </div>
              <p className="text-xs text-gray-500">Emitida em {formatDateTime(order.opened_at)}</p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${STATUS_COLORS[order.status]}`}>
              {order.status}
            </span>
          </div>

          <hr className="border-gray-200" />

          {/* Veículo e cliente */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Veículo</p>
              <p className="font-bold text-gray-900 mt-0.5">
                {formatPlate(order.vehicle?.plate)} — {order.vehicle?.brand} {order.vehicle?.model}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Ano</p>
              <p className="font-semibold text-gray-800 mt-0.5">{order.vehicle?.year ?? '—'}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Cliente</p>
              <p className="font-semibold text-gray-800 mt-0.5">{order.vehicle?.owner?.name ?? '—'}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Telefone</p>
              <p className="font-semibold text-gray-800 mt-0.5">{order.vehicle?.owner?.phone ?? '—'}</p>
            </div>
            {order.mileage_at_entry && (
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Km na entrada</p>
                <p className="font-semibold text-gray-800 mt-0.5">{order.mileage_at_entry?.toLocaleString('pt-BR')} km</p>
              </div>
            )}
            {order.payment_method && (
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Pagamento</p>
                <p className="font-semibold text-gray-800 mt-0.5">{order.payment_method}</p>
              </div>
            )}
          </div>

          {order.diagnosis && (
            <div className="bg-white rounded-lg border border-gray-200 px-4 py-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1">Diagnóstico / Reclamação</p>
              <p className="text-gray-700">{order.diagnosis}</p>
            </div>
          )}

          {/* Tabela de itens */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100 text-gray-500">
                <th className="px-3 py-2 text-left rounded-tl-lg">Tipo</th>
                <th className="px-3 py-2 text-left">Descrição</th>
                <th className="px-3 py-2 text-right">Qtd</th>
                <th className="px-3 py-2 text-right">Unit.</th>
                <th className="px-3 py-2 text-right rounded-tr-lg">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.length === 0 && (
                <tr><td colSpan={5} className="px-3 py-4 text-center text-gray-400">Sem itens.</td></tr>
              )}
              {items.map(item => (
                <tr key={item.id} className="text-gray-700">
                  <td className="px-3 py-2">
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      item.type === 'Peça' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                    }`}>{item.type}</span>
                  </td>
                  <td className="px-3 py-2">{item.description}</td>
                  <td className="px-3 py-2 text-right">{item.quantity}</td>
                  <td className="px-3 py-2 text-right">{formatCurrency(item.unit_price)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-300">
                <td colSpan={4} className="px-3 py-3 text-right font-bold text-gray-700 text-sm">Total</td>
                <td className="px-3 py-3 text-right font-bold text-gray-900 text-base">{formatCurrency(total)}</td>
              </tr>
            </tfoot>
          </table>

          {/* Assinaturas */}
          <div className="grid grid-cols-2 gap-8 pt-6 mt-4">
            <div>
              <div className="border-t border-gray-300 pt-2">
                <p className="text-xs text-gray-400">Assinatura do responsável</p>
              </div>
            </div>
            <div>
              <div className="border-t border-gray-300 pt-2">
                <p className="text-xs text-gray-400">Assinatura do cliente</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
          <Button onClick={handlePrint}>
            <Printer size={15} /> Imprimir
          </Button>
        </div>
      </div>
    </>
  )
}

// ── OrderForm ─────────────────────────────────────────────────────────────────
function OrderForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({ defaultValues })
  const [plateSearch, setPlateSearch] = useState('')
  const [vehicleResults, setVehicleResults] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(defaultValues?.vehicle ?? null)

  useEffect(() => {
    setValue('vehicle_id', selectedVehicle?.id ?? defaultValues?.vehicle_id ?? '', {
      shouldValidate: true, shouldDirty: true,
    })
  }, [defaultValues?.vehicle_id, selectedVehicle, setValue])

  async function searchVehicle() {
    if (!plateSearch.trim()) return
    try {
      const res = await vehicleApi.list({ plate: plateSearch.toUpperCase() })
      setVehicleResults(res.data?.data ?? [])
    } catch { toast.error('Erro ao buscar veículo') }
  }

  function normalizeOrderForm(data) {
    return {
      ...data,
      vehicle_id: Number(data.vehicle_id),
      mileage_at_entry: data.mileage_at_entry === '' || data.mileage_at_entry == null
        ? null
        : Number(String(data.mileage_at_entry).replace(/\D/g, '')),
    }
  }

  return (
    <form onSubmit={handleSubmit(d => onSubmit(normalizeOrderForm(d)))} className="space-y-5">
      {/* Veículo */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Veículo</p>
        {selectedVehicle ? (
          <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
            <div>
              <p className="font-bold text-gray-900 font-mono">{formatPlate(selectedVehicle.plate)}</p>
              <p className="text-sm text-gray-500 mt-0.5">
                {selectedVehicle.brand} {selectedVehicle.model} {selectedVehicle.year} — {selectedVehicle.owner?.name}
              </p>
            </div>
            <button type="button" className="text-xs text-orange-600 hover:text-orange-800 font-semibold"
              onClick={() => setSelectedVehicle(null)}>
              Trocar
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={plateSearch}
                onChange={e => setPlateSearch(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), searchVehicle())}
                placeholder="Digite a placa..."
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
              />
              <Button type="button" size="sm" onClick={searchVehicle}>Buscar</Button>
            </div>
            {vehicleResults.length > 0 && (
              <div className="border border-gray-200 rounded-xl divide-y overflow-hidden bg-white shadow-sm">
                {vehicleResults.map(v => (
                  <button key={v.id} type="button"
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 transition-colors"
                    onClick={() => { setSelectedVehicle(v); setVehicleResults([]) }}>
                    <span className="font-mono font-bold">{formatPlate(v.plate)}</span>
                    <span className="text-gray-500 ml-2">{v.brand} {v.model}</span>
                    <span className="text-gray-400 ml-1">({v.owner?.name})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <input type="hidden" {...register('vehicle_id', { required: true })} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="Kilometragem na entrada" type="number"
          {...register('mileage_at_entry', { min: 0, setValueAs: v => v === '' ? '' : String(v ?? '').replace(/\D/g, '') })} />
        <Select label="Status" options={STATUS_OPTIONS} {...register('status')} />
        <div className="col-span-2">
          <Input label="Diagnóstico / Reclamação" {...register('diagnosis')} />
        </div>
        <div className="col-span-2">
          <Input label="Observações internas" {...register('notes')} />
        </div>
        <Select label="Forma de pagamento" options={PAYMENT_OPTIONS} placeholder="A definir"
          {...register('payment_method')} />
        <Input label="Valor total (R$)" type="number" step="0.01" min="0" placeholder="0,00"
          {...register('total', { min: 0, valueAsNumber: true })} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}

// ── ItemsPanel ────────────────────────────────────────────────────────────────
function ItemsPanel({ order, onClose, forceAba }) {
  const qc = useQueryClient()
  const [aba, setAba] = useState(forceAba ?? 'servicos')

  // ── Formulário de serviço ─────────────────────────────────────────────────
  const formServ = useForm({ defaultValues: { quantity: 1 } })

  // ── Formulário de peça ────────────────────────────────────────────────────
  const formPeca = useForm({ defaultValues: { quantity: 1 } })
  const [produtoSelecionado, setProdutoSelecionado] = useState(null)
  const [buscaPeca, setBuscaPeca] = useState('')

  const { data: estoqueData } = useQuery({
    queryKey: ['estoque-select'],
    queryFn: () => estoqueApi.list({ limit: 200 }).then(r => r.data),
  })
  const produtos = estoqueData?.data ?? []
  const produtosFiltrados = produtos.filter(p =>
    !buscaPeca || p.nome.toLowerCase().includes(buscaPeca.toLowerCase()) || p.codigo.toLowerCase().includes(buscaPeca.toLowerCase())
  )

  function selecionarProduto(p) {
    setProdutoSelecionado(p)
    formPeca.setValue('description', p.nome)
    formPeca.setValue('unit_price', p.venda)
    formPeca.setValue('estoque_id', p.id)
    formPeca.setValue('quantity', 1)
    setBuscaPeca('')
  }

  function normalizeItemForm(data) {
    return {
      ...data,
      quantity:   Number(String(data.quantity   ?? '').replace(',', '.')),
      unit_price: Number(String(data.unit_price ?? '').replace(',', '.')),
    }
  }

  const addItem = useMutation({
    mutationFn: data => serviceOrderApi.addItem(order.id, data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      qc.invalidateQueries({ queryKey: ['service-order', String(order.id)] })
      qc.invalidateQueries({ queryKey: ['estoque-select'] })
      qc.invalidateQueries({ queryKey: ['estoque'] })
      formServ.reset({ quantity: 1 })
      formPeca.reset({ quantity: 1 })
      setProdutoSelecionado(null)
      const msg = vars.type === 'Peça' && order.status === 'Em andamento'
        ? 'Peça adicionada e estoque baixado!'
        : 'Item adicionado!'
      toast.success(msg)
    },
    onError: e => toast.error(e?.response?.data?.message ?? e?.userMessage ?? 'Erro'),
  })

  const removeItem = useMutation({
    mutationFn: itemId => serviceOrderApi.removeItem(order.id, itemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      qc.invalidateQueries({ queryKey: ['service-order', String(order.id)] })
      qc.invalidateQueries({ queryKey: ['estoque-select'] })
      qc.invalidateQueries({ queryKey: ['estoque'] })
      toast.success('Item removido.')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro'),
  })

  const { data: orderDetail } = useQuery({
    queryKey: ['service-order', String(order.id)],
    queryFn: () => serviceOrderApi.get(order.id).then(r => r.data),
  })

  const items  = orderDetail?.items ?? order.items ?? []
  const total  = orderDetail?.total ?? order.total ?? 0
  const emAndamento = order.status === 'Em andamento'

  const servicos = items.filter(i => i.type === 'Serviço')
  const pecas    = items.filter(i => i.type === 'Peça')

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex items-center gap-3">
        <span className="font-mono font-bold text-orange-500">#{order.id}</span>
        <span className="text-gray-400">—</span>
        <span className="font-bold text-gray-800">{formatPlate(order.vehicle?.plate)}</span>
        <span className="text-sm text-gray-500">{order.vehicle?.brand} {order.vehicle?.model}</span>
        <span className={`ml-auto text-xs px-2.5 py-1 rounded-full font-semibold ring-1 ${
          emAndamento ? 'bg-yellow-50 text-yellow-700 ring-yellow-200' : 'bg-gray-50 text-gray-500 ring-gray-200'
        }`}>{order.status}</span>
      </div>

      {/* Abas — só exibe quando ItemsPanel é usado standalone */}
      {!forceAba && (
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setAba('servicos')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
              aba === 'servicos' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Serviços <span className="ml-1.5 text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{servicos.length}</span>
          </button>
          <button
            onClick={() => setAba('pecas')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px flex items-center gap-1.5 ${
              aba === 'pecas' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Package size={14} /> Peças Utilizadas
            <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{pecas.length}</span>
          </button>
        </div>
      )}

      {/* ── ABA SERVIÇOS ─────────────────────────────────────────────────────── */}
      {aba === 'servicos' && (
        <div className="space-y-4">
          <form onSubmit={formServ.handleSubmit(d => addItem.mutate(normalizeItemForm({ ...d, type: 'Serviço' })))}
            className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Adicionar serviço</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Input label="Descrição do serviço" required {...formServ.register('description', { required: true })} />
              </div>
              <Input label="Qtd" type="number" step="0.01" required {...formServ.register('quantity', { required: true, min: 0.01 })} />
              <Input label="Valor unitário (R$)" type="number" step="0.01" required {...formServ.register('unit_price', { required: true, min: 0 })} />
            </div>
            <Button type="submit" size="sm" disabled={addItem.isPending}>
              <Plus size={14} /> Adicionar serviço
            </Button>
          </form>

          {/* Lista de serviços */}
          <ItemTable items={servicos} onRemove={id => removeItem.mutate(id)} total={null} />
        </div>
      )}

      {/* ── ABA PEÇAS ────────────────────────────────────────────────────────── */}
      {aba === 'pecas' && (
        <div className="space-y-4">
          {/* Aviso de baixa automática */}
          {emAndamento && (
            <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <Info size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 leading-relaxed">
                Esta OS está <strong>Em andamento</strong>. Ao adicionar uma peça do estoque, a quantidade será
                descontada automaticamente. Ao remover, o estoque é restaurado.
              </p>
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Adicionar peça</p>

            {/* Busca no estoque */}
            {!produtoSelecionado ? (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">
                  Selecionar do estoque
                </label>
                <input
                  value={buscaPeca}
                  onChange={e => setBuscaPeca(e.target.value)}
                  placeholder="Buscar por nome ou código..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white mb-2"
                />
                {produtosFiltrados.length > 0 && (
                  <div className="border border-gray-100 rounded-xl overflow-hidden bg-white shadow-sm max-h-44 overflow-y-auto">
                    {produtosFiltrados.map(p => (
                      <button key={p.id} type="button"
                        onClick={() => selecionarProduto(p)}
                        className="w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 transition-colors flex items-center justify-between border-b border-gray-50 last:border-0">
                        <div>
                          <span className="font-semibold text-gray-800">{p.nome}</span>
                          <span className="ml-2 font-mono text-xs text-gray-400">{p.codigo}</span>
                        </div>
                        <div className="text-right flex-shrink-0 ml-4">
                          <span className={`text-xs font-bold ${p.estoque === 0 ? 'text-red-500' : p.estoque <= p.minimo ? 'text-yellow-600' : 'text-green-600'}`}>
                            {p.estoque} un.
                          </span>
                          <span className="ml-2 text-xs text-gray-500">{formatCurrency(p.venda)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {buscaPeca && produtosFiltrados.length === 0 && (
                  <p className="text-xs text-gray-400 text-center py-2">Nenhum produto encontrado.</p>
                )}
                <div className="mt-2 pt-2 border-t border-dashed border-gray-200">
                  <p className="text-xs text-gray-400 mb-2">Ou adicionar manualmente (sem vincular estoque):</p>
                  <form onSubmit={formPeca.handleSubmit(d => addItem.mutate(normalizeItemForm({ ...d, type: 'Peça', estoque_id: null, description: d.description || 'Peça avulsa' })))}
                    className="grid grid-cols-2 gap-2">
                    <input type="hidden" {...formPeca.register('description')} />
                    <Input label="Qtd" type="number" step="0.01" required {...formPeca.register('quantity', { required: true, min: 0.01 })} />
                    <Input label="Valor unitário (R$)" type="number" step="0.01" required {...formPeca.register('unit_price', { required: true, min: 0 })} />
                    <div className="col-span-2 flex justify-end">
                      <Button type="submit" size="sm" variant="ghost" disabled={addItem.isPending}>
                        <Plus size={14} /> Adicionar manual
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            ) : (
              /* Produto selecionado: formulário de quantidade */
              <form onSubmit={formPeca.handleSubmit(d => addItem.mutate(normalizeItemForm({ ...d, type: 'Peça' })))}
                className="space-y-3">
                <input type="hidden" {...formPeca.register('estoque_id')} />
                <div className="flex items-center justify-between bg-white border border-orange-200 rounded-xl px-4 py-3">
                  <div>
                    <p className="font-bold text-sm text-gray-900">{produtoSelecionado.nome}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {produtoSelecionado.codigo} · Estoque disponível:
                      <span className={`ml-1 font-bold ${produtoSelecionado.estoque === 0 ? 'text-red-500' : 'text-green-600'}`}>
                        {produtoSelecionado.estoque} un.
                      </span>
                    </p>
                  </div>
                  <button type="button" onClick={() => { setProdutoSelecionado(null); formPeca.reset({ quantity: 1 }) }}
                    className="text-xs text-gray-400 hover:text-gray-600 ml-4">Trocar</button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Qtd a utilizar" type="number" step="1" min="1" max={produtoSelecionado.estoque || undefined} required
                    {...formPeca.register('quantity', { required: true, min: 1 })} />
                  <Input label="Valor unitário (R$)" type="number" step="0.01" required
                    {...formPeca.register('unit_price', { required: true, min: 0 })} />
                  <input type="hidden" {...formPeca.register('description')} />
                </div>
                <Button type="submit" size="sm" disabled={addItem.isPending || produtoSelecionado.estoque === 0}>
                  <Plus size={14} />
                  {emAndamento ? 'Adicionar e baixar estoque' : 'Adicionar peça'}
                </Button>
                {produtoSelecionado.estoque === 0 && (
                  <p className="text-xs text-red-500">Produto sem estoque disponível.</p>
                )}
              </form>
            )}
          </div>

          {/* Lista de peças */}
          <ItemTable items={pecas} onRemove={id => removeItem.mutate(id)} total={null} />
        </div>
      )}

      {/* Total geral */}
      <div className="flex items-center justify-between border-t border-gray-200 pt-4">
        <span className="text-sm font-semibold text-gray-500">Total da OS</span>
        <span className="text-lg font-bold text-gray-900">{formatCurrency(total)}</span>
      </div>
    </div>
  )
}

// ── Tabela de itens reutilizável ──────────────────────────────────────────────
function ItemTable({ items, onRemove, total }) {
  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-gray-400 uppercase tracking-wide bg-gray-50 border-b">
            <th className="px-4 py-3">Descrição</th>
            <th className="px-4 py-3 text-right">Qtd</th>
            <th className="px-4 py-3 text-right">Unit.</th>
            <th className="px-4 py-3 text-right">Subtotal</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {items.length === 0 && (
            <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">Nenhum item ainda.</td></tr>
          )}
          {items.map(item => (
            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-gray-700">{item.description}</td>
              <td className="px-4 py-3 text-right text-gray-600">{item.quantity}</td>
              <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(item.unit_price)}</td>
              <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
              <td className="px-4 py-3">
                <button onClick={() => onRemove(item.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                  <X size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        {total !== null && (
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50">
              <td colSpan={3} className="px-4 py-3 text-right font-semibold text-gray-700 text-sm">Total</td>
              <td className="px-4 py-3 text-right font-bold text-gray-900 text-base">{formatCurrency(total)}</td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

// ── Status badge inline ───────────────────────────────────────────────────────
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

// ── Modal unificado de edição de OS (dados + serviços + peças) ───────────────
function OSModalEditar({ order, onSave, saving, onClose }) {
  const [aba, setAba] = useState('dados')

  const abas = [
    { key: 'dados', label: 'Dados da OS' },
    { key: 'pecas', label: 'Peças Utilizadas', icon: Package },
  ]

  return (
    <Modal open title="Editar OS" onClose={onClose} size="xl">
      {/* Navegação por abas */}
      <div className="flex border-b border-gray-200 -mx-6 px-6 mb-5">
        {abas.map(a => (
          <button key={a.key} onClick={() => setAba(a.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
              aba === a.key
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {a.icon && <a.icon size={14} />}
            {a.label}
          </button>
        ))}
      </div>

      {aba === 'dados' && (
        <OrderForm defaultValues={order} onSubmit={d => { onSave(d); }} loading={saving} />
      )}
      {aba === 'pecas' && (
        <ItemsPanel order={order} onClose={onClose} forceAba="pecas" />
      )}
    </Modal>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function OrdensServico() {
  const qc = useQueryClient()
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal]     = useState(null)
  const [printModal, setPrintModal] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['service-orders', { status: filterStatus || undefined }],
    queryFn: () => serviceOrderApi.list(filterStatus ? { status: filterStatus } : {}).then(r => r.data),
  })

  // Para impressão: busca detalhe completo (com itens)
  const { data: printDetail, isLoading: loadingPrint } = useQuery({
    queryKey: ['service-order', String(printModal?.id ?? '')],
    queryFn: () => serviceOrderApi.get(printModal.id).then(r => r.data),
    enabled: !!printModal?.id,
  })

  const save = useMutation({
    mutationFn: form =>
      modal.data?.id ? serviceOrderApi.update(modal.data.id, form) : serviceOrderApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success(modal.data?.id ? 'OS atualizada!' : 'OS criada!')
      setModal(null)
    },
    onError: e => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: id => serviceOrderApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-orders'] })
      toast.success('OS removida.')
    },
    onError: e => toast.error(e.userMessage),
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

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Filtro */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <div className="relative">
            <select
              className="text-sm outline-none text-gray-600 appearance-none pr-6 bg-transparent cursor-pointer"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="">Todos os status</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {isLoading ? <PageSpinner /> : data?.data?.length === 0 ? <EmptyState /> : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data?.data?.map(os => (
              <div key={os.id}
                className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow flex flex-col">

                {/* Topo: número + status */}
                <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100">
                  <span className="font-mono text-xs text-gray-400 font-semibold">OS #{os.id}</span>
                  <StatusChip status={os.status} />
                </div>

                {/* Veículo + cliente */}
                <div className="px-5 py-3 flex-1 space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono font-bold text-gray-900 text-sm tracking-wider">
                      {formatPlate(os.vehicle?.plate)}
                    </span>
                    <span className="text-xs text-gray-400 truncate">
                      {os.vehicle?.brand} {os.vehicle?.model}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 font-medium">{os.vehicle?.owner?.name ?? '—'}</span>
                    <span className="text-xs text-gray-400">{formatDateTime(os.opened_at)}</span>
                  </div>

                  {os.diagnosis && (
                    <p className="text-xs text-gray-400 line-clamp-1 italic">"{os.diagnosis}"</p>
                  )}
                </div>

                {/* Total + ações */}
                <div className="px-5 pb-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <div>
                    <p className="text-xs text-gray-400">Total</p>
                    <p className="text-base font-bold text-gray-900">{formatCurrency(os.total)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button title="Imprimir OS" onClick={() => setPrintModal(os)}
                      className="p-2 rounded-lg text-gray-400 hover:bg-orange-50 hover:text-orange-500 transition-colors">
                      <Printer size={15} />
                    </button>
                    <button title="Editar OS / Serviços / Peças" onClick={() => setModal({ mode: 'edit', data: os })}
                      className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button title="Remover"
                      onClick={() => { if (confirm('Remover esta OS?')) remove.mutate(os.id) }}
                      className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: criar nova OS */}
      <Modal open={!!modal && !modal.data?.id} title="Nova Ordem de Serviço"
        onClose={() => setModal(null)} size="lg">
        {modal && !modal.data?.id && (
          <OrderForm defaultValues={modal.data} onSubmit={d => save.mutate(d)} loading={save.isPending} />
        )}
      </Modal>

      {/* Modal: editar OS existente (abas unificadas) */}
      {modal?.data?.id && (
        <OSModalEditar
          order={modal.data}
          onSave={d => save.mutate(d)}
          saving={save.isPending}
          onClose={() => setModal(null)}
        />
      )}

      {/* Modal: impressão */}
      <Modal open={!!printModal} title="Pré-visualização de impressão"
        onClose={() => setPrintModal(null)} size="xl">
        {printModal && (
          loadingPrint
            ? <PageSpinner />
            : <PrintPreview order={{ ...printModal, ...(printDetail ?? {}) }} onClose={() => setPrintModal(null)} />
        )}
      </Modal>
    </div>
  )
}