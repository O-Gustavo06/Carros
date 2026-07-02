import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus, Search, ShoppingCart, Trash2, Eye, X, Package
} from 'lucide-react'
import { compraApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency } from '../lib/utils'

const FORMAS_PAG = ['Dinheiro','PIX','Cartão de Débito','Cartão de Crédito','Boleto','Prazo','Outro']

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_CFG = {
  Confirmada: 'bg-green-50 text-green-700 border-green-200',
  Pendente:   'bg-yellow-50 text-yellow-700 border-yellow-200',
  Cancelada:  'bg-red-50 text-red-600 border-red-200',
}

// ── Formulário de compra ──────────────────────────────────────────────────────
function CompraForm({ onSubmit, loading, onClose }) {
  const { register, handleSubmit, control, watch } = useForm({
    defaultValues: {
      data_compra: new Date().toISOString().slice(0, 10),
      itens: [{ descricao: '', quantidade: 1, valor_unitario: '' }],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' })

  const itens = watch('itens') ?? []
  const total = itens.reduce((s, it) => s + ((Number(it.quantidade) || 0) * (Number(it.valor_unitario) || 0)), 0)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Fornecedor</label>
          <input {...register('fornecedor')} placeholder="Nome do fornecedor..." className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Data da compra</label>
          <input type="date" {...register('data_compra', { required: true })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Nota Fiscal</label>
          <input {...register('nota_fiscal')} placeholder="Número da NF..." className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Forma de pagamento</label>
          <select {...register('forma_pagamento')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50">
            <option value="">—</option>
            {FORMAS_PAG.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Observações</label>
          <input {...register('observacoes')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
      </div>

      {/* Itens */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Itens comprados</p>
          <button type="button" onClick={() => append({ descricao: '', quantidade: 1, valor_unitario: '' })}
            className="text-xs text-orange-600 hover:text-orange-800 font-semibold flex items-center gap-1">
            <Plus size={12} /> Adicionar item
          </button>
        </div>

        <div className="space-y-2">
          {fields.map((field, index) => (
            <div key={field.id} className="bg-gray-50 border border-gray-200 rounded-xl p-3 grid grid-cols-12 gap-2 items-end">
              <div className="col-span-12 sm:col-span-5">
                <label className="text-[10px] uppercase text-gray-400 font-semibold block mb-1">Descrição</label>
                <input {...register(`itens.${index}.descricao`, { required: true })} placeholder="Ex: Óleo de motor, filtro..." className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-400 bg-white" />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <label className="text-[10px] uppercase text-gray-400 font-semibold block mb-1">Qtd</label>
                <input type="number" min="1" step="1" {...register(`itens.${index}.quantidade`, { required: true, min: 1, valueAsNumber: true })} className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-400 bg-white" />
              </div>
              <div className="col-span-6 sm:col-span-2">
                <label className="text-[10px] uppercase text-gray-400 font-semibold block mb-1">Valor unit.</label>
                <input type="number" step="0.01" min="0" {...register(`itens.${index}.valor_unitario`, { required: true, min: 0, valueAsNumber: true })} className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-400 bg-white" />
              </div>
              <div className="col-span-2 sm:col-span-1 flex justify-end">
                {fields.length > 1 && (
                  <button type="button" onClick={() => remove(index)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end mt-3 pr-2">
          <p className="text-sm font-bold text-gray-700">
            Total: <span className="text-orange-600 text-base">{formatCurrency(total)}</span>
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
        <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Salvando...' : 'Registrar compra'}</Button>
      </div>
    </form>
  )
}

// ── Modal de detalhes ─────────────────────────────────────────────────────────
function CompraDetail({ id, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['compra', id],
    queryFn: () => compraApi.get(id).then(r => r.data),
  })

  if (isLoading) return <PageSpinner />
  const compra = data

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-gray-400 uppercase font-semibold">Fornecedor</p>
          <p className="font-semibold text-gray-800 mt-0.5">{compra?.fornecedor ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase font-semibold">Data</p>
          <p className="font-semibold text-gray-800 mt-0.5">{new Date(compra?.data_compra).toLocaleDateString('pt-BR')}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase font-semibold">Nota Fiscal</p>
          <p className="font-semibold text-gray-800 mt-0.5">{compra?.nota_fiscal ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase font-semibold">Pagamento</p>
          <p className="font-semibold text-gray-800 mt-0.5">{compra?.forma_pagamento ?? '—'}</p>
        </div>
      </div>

      <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wide border-b">
              <th className="px-4 py-2 text-left">Produto</th>
              <th className="px-4 py-2 text-right">Qtd</th>
              <th className="px-4 py-2 text-right">Unit.</th>
              <th className="px-4 py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(compra?.itens ?? []).map(item => (
              <tr key={item.id}>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-gray-800">{item.descricao}</p>
                  {item.produto_codigo && <p className="text-xs text-gray-400">{item.produto_codigo}</p>}
                </td>
                <td className="px-4 py-2.5 text-right text-gray-600">{item.quantidade}</td>
                <td className="px-4 py-2.5 text-right text-gray-600">{formatCurrency(item.valor_unitario)}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50">
              <td colSpan={3} className="px-4 py-3 text-right font-semibold text-gray-700 text-sm">Total</td>
              <td className="px-4 py-3 text-right font-black text-gray-900">{formatCurrency(compra?.valor_total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Compras() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [detailId, setDetailId] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['compras', search],
    queryFn: () => compraApi.list({ search: search || undefined }).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form => compraApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['compras'] })
      qc.invalidateQueries({ queryKey: ['estoque'] })
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Compra registrada! Estoque atualizado automaticamente.')
      setModal(false)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao registrar compra'),
  })

  const compras = data?.data ?? []

  return (
    <div>
      <PageHeader
        title="Compras"
        description="Entrada de mercadorias e atualização automática do estoque"
        action={<Button onClick={() => setModal(true)}><Plus size={16} /> Nova Compra</Button>}
      />

      <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm">
        {/* Filtro */}
        <div className="p-5 border-b border-gray-100">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-3 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por fornecedor ou nota fiscal..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
            />
          </div>
        </div>

        {isLoading ? <PageSpinner /> : compras.length === 0 ? (
          <EmptyState message="Nenhuma compra registrada ainda." />
        ) : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead>
              <tr className="text-left text-sm text-slate-400 border-b border-gray-100">
                <th className="px-7 py-4 font-semibold">Nº</th>
                <th className="px-7 py-4 font-semibold">Data</th>
                <th className="px-7 py-4 font-semibold">Fornecedor</th>
                <th className="px-7 py-4 font-semibold">Nota Fiscal</th>
                <th className="px-7 py-4 font-semibold">Itens</th>
                <th className="px-7 py-4 font-semibold">Pagamento</th>
                <th className="px-7 py-4 font-semibold">Status</th>
                <th className="px-7 py-4 font-semibold text-right">Total</th>
                <th className="px-7 py-4 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {compras.map(compra => (
                <tr key={compra.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                  <td className="px-7 py-4 font-mono text-xs text-gray-400">#{compra.id}</td>
                  <td className="px-7 py-4 text-gray-600 text-sm">{new Date(compra.data_compra).toLocaleDateString('pt-BR')}</td>
                  <td className="px-7 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <ShoppingCart size={14} className="text-blue-500" />
                      </div>
                      <span className="font-medium text-gray-800">{compra.fornecedor ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-7 py-4 text-gray-500 font-mono text-xs">{compra.nota_fiscal ?? '—'}</td>
                  <td className="px-7 py-4 text-gray-500 text-sm">{compra.itens?.length ?? 0} itens</td>
                  <td className="px-7 py-4 text-gray-500 text-xs">{compra.forma_pagamento ?? '—'}</td>
                  <td className="px-7 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_CFG[compra.status] ?? STATUS_CFG.Confirmada}`}>
                      {compra.status}
                    </span>
                  </td>
                  <td className="px-7 py-4 text-right font-bold text-gray-900">{formatCurrency(compra.valor_total)}</td>
                  <td className="px-7 py-4">
                    <button onClick={() => setDetailId(compra.id)}
                      className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors" title="Ver detalhes">
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>

      {/* Modal nova compra */}
      <Modal open={modal} title="Nova Compra" onClose={() => setModal(false)} size="xl">
        <CompraForm onSubmit={d => save.mutate(d)} loading={save.isPending} onClose={() => setModal(false)} />
      </Modal>

      {/* Modal detalhes */}
      <Modal open={!!detailId} title={`Compra #${detailId}`} onClose={() => setDetailId(null)} size="lg">
        {detailId && <CompraDetail id={detailId} onClose={() => setDetailId(null)} />}
      </Modal>
    </div>
  )
}
