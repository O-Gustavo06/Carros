import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus, Search, Package, Pencil, Trash2,
  ArrowDown, ArrowUp
} from 'lucide-react'
import { estoqueApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency } from '../lib/utils'

function getStatus(item) {
  if (item.estoque === 0)
    return { label: 'Sem Estoque', className: 'bg-red-50 text-red-600 border border-red-200' }
  if (item.estoque <= item.minimo)
    return { label: 'Estoque Baixo', className: 'bg-yellow-50 text-yellow-700 border border-yellow-200' }
  return { label: 'Disponível', className: 'bg-green-50 text-green-600 border border-green-200' }
}

// ── Categorias disponíveis ────────────────────────────────────────────────────
const CATEGORIAS = [
  'Lubrificantes',
  'Filtros',
  'Freios',
  'Suspensão',
  'Elétrica',
  'Motor',
  'Transmissão',
  'Arrefecimento',
  'Escapamento',
  'Pneus e Rodas',
  'Carroceria',
  'Outro',
]

// ── Formulário de produto ─────────────────────────────────────────────────────
function ItemForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input
            label="Nome do produto"
            required
            error={errors.nome?.message}
            {...register('nome', { required: 'Obrigatório' })}
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">
            Categoria
          </label>
          <select
            {...register('categoria')}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
          >
            <option value="">Selecione...</option>
            {CATEGORIAS.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <Input
          label="Qtd. em estoque"
          type="number"
          min="0"
          required
          error={errors.quantidade?.message}
          {...register('quantidade', { required: 'Obrigatório', min: 0, valueAsNumber: true })}
        />
        <Input
          label="Qtd. mínima"
          type="number"
          min="0"
          {...register('quantidade_minima', { min: 0, valueAsNumber: true })}
        />
        <Input
          label="Preço de custo (R$)"
          type="number"
          step="0.01"
          min="0"
          {...register('preco_custo', { min: 0, valueAsNumber: true })}
        />
        <Input
          label="Preço de venda (R$)"
          type="number"
          step="0.01"
          min="0"
          {...register('preco_venda', { min: 0, valueAsNumber: true })}
        />
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">
            Descrição
          </label>
          <textarea
            {...register('descricao')}
            rows={2}
            placeholder="Descrição opcional..."
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50 resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}

// ── Modal de movimentação ─────────────────────────────────────────────────────
function MovModal({ item, onClose }) {
  const qc = useQueryClient()
  const [tipo, setTipo] = useState('entrada')
  const [qty, setQty] = useState(1)

  const mov = useMutation({
    mutationFn: () => estoqueApi.movimentar(item.id, { tipo, quantidade: Number(qty) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['estoque'] })
      toast.success(tipo === 'entrada' ? 'Entrada registrada!' : 'Saída registrada!')
      onClose()
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao movimentar'),
  })

  return (
    <div className="space-y-5">
      <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
        <p className="font-bold text-gray-900">{item.nome}</p>
        <p className="text-sm text-gray-500 mt-0.5">
          Código: <span className="font-mono">{item.codigo}</span> — Estoque atual: <strong>{item.estoque}</strong>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">
            Tipo
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setTipo('entrada')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                tipo === 'entrada'
                  ? 'bg-green-500 text-white border-green-500'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-green-300'
              }`}
            >
              <ArrowDown size={14} className="inline mr-1" /> Entrada
            </button>
            <button
              onClick={() => setTipo('saida')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                tipo === 'saida'
                  ? 'bg-red-500 text-white border-red-500'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-red-300'
              }`}
            >
              <ArrowUp size={14} className="inline mr-1" /> Saída
            </button>
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">
            Quantidade
          </label>
          <input
            type="number"
            min="1"
            value={qty}
            onChange={e => setQty(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button
          onClick={() => mov.mutate()}
          disabled={mov.isPending || qty < 1}
        >
          {mov.isPending ? 'Salvando...' : tipo === 'entrada' ? 'Registrar Entrada' : 'Registrar Saída'}
        </Button>
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Estoque() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [categoria, setCategoria] = useState('')
  const [modal, setModal] = useState(null)   // null | { mode: 'create'|'edit', data? }
  const [movItem, setMovItem] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['estoque', { search, categoria }],
    queryFn: () => estoqueApi.list({ search: search || undefined, categoria: categoria || undefined }).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form =>
      modal?.data?.id
        ? estoqueApi.update(modal.data.id, form)
        : estoqueApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['estoque'] })
      toast.success(modal?.data?.id ? 'Produto atualizado!' : 'Produto cadastrado!')
      setModal(null)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao salvar'),
  })

  const remove = useMutation({
    mutationFn: id => estoqueApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['estoque'] })
      toast.success('Produto removido.')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao remover'),
  })

  const produtos = data?.data ?? []

  return (
    <div>
      <PageHeader
        title="Estoque"
        description="Controle de peças e produtos"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Nova Peça
          </Button>
        }
      />

      {/* Card principal */}
      <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm">

        {/* Filtros */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-3.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Pesquisar peça ou código..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <select
              value={categoria}
              onChange={e => setCategoria(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm text-gray-600"
            >
              <option value="">Todas Categorias</option>
              {CATEGORIAS.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Conteúdo */}
        {isLoading ? (
          <PageSpinner />
        ) : produtos.length === 0 ? (
          <EmptyState message="Nenhum produto cadastrado ainda." />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-slate-400 border-b border-gray-100">
                <th className="px-7 py-4 font-semibold">Código</th>
                <th className="px-7 py-4 font-semibold">Produto</th>
                <th className="px-7 py-4 font-semibold">Categoria</th>
                <th className="px-7 py-4 font-semibold">Estoque</th>
                <th className="px-7 py-4 font-semibold">Custo</th>
                <th className="px-7 py-4 font-semibold">Venda</th>
                <th className="px-7 py-4 font-semibold">Status</th>
                <th className="px-7 py-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map(produto => {
                const status = getStatus(produto)
                return (
                  <tr key={produto.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                    <td className="px-7 py-5 text-slate-500 font-mono text-sm">{produto.codigo}</td>

                    <td className="px-7 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                          <Package size={18} className="text-orange-500" />
                        </div>
                        <div>
                          <span className="font-medium text-slate-800">{produto.nome}</span>
                          {produto.descricao && (
                            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]">{produto.descricao}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-7 py-5 text-slate-500">{produto.categoria ?? '—'}</td>

                    <td className="px-7 py-5">
                      <span className={`font-bold ${produto.estoque === 0 ? 'text-red-600' : produto.estoque <= produto.minimo ? 'text-yellow-700' : 'text-gray-900'}`}>
                        {produto.estoque}
                      </span>
                      {produto.minimo > 0 && (
                        <span className="text-gray-400 text-xs ml-1">/ mín {produto.minimo}</span>
                      )}
                    </td>

                    <td className="px-7 py-5 text-slate-500">{formatCurrency(produto.custo)}</td>
                    <td className="px-7 py-5 font-semibold text-slate-800">{formatCurrency(produto.venda)}</td>

                    <td className="px-7 py-5">
                      <span className={`px-4 py-1.5 rounded-full text-sm font-medium ${status.className}`}>
                        {status.label}
                      </span>
                    </td>

                    <td className="px-7 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          title="Registrar entrada"
                          onClick={() => setMovItem(produto)}
                          className="p-2 rounded-lg text-green-600 hover:bg-green-50 transition-colors"
                        >
                          <ArrowDown size={16} />
                        </button>
                        <button
                          title="Registrar saída"
                          onClick={() => setMovItem(produto)}
                          className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          title="Editar"
                          onClick={() => setModal({ mode: 'edit', data: produto })}
                          className="p-2 rounded-lg text-slate-500 hover:bg-gray-100 transition-colors"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Excluir"
                          onClick={() => {
                            if (confirm(`Remover "${produto.nome}" do estoque?`)) {
                              remove.mutate(produto.id)
                            }
                          }}
                          className="p-2 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal criar/editar */}
      <Modal
        open={!!modal}
        title={modal?.data?.id ? 'Editar Produto' : 'Novo Produto'}
        onClose={() => setModal(null)}
        size="lg"
      >
        {modal && (
          <ItemForm
            defaultValues={modal.data
              ? {
                  nome: modal.data.nome,
                  categoria: modal.data.categoria,
                  quantidade: modal.data.estoque,
                  quantidade_minima: modal.data.minimo,
                  preco_custo: modal.data.custo,
                  preco_venda: modal.data.venda,
                  descricao: modal.data.descricao,
                }
              : { quantidade: 0, quantidade_minima: 0 }
            }
            onSubmit={d => save.mutate(d)}
            loading={save.isPending}
          />
        )}
      </Modal>

      {/* Modal movimentação */}
      <Modal
        open={!!movItem}
        title="Movimentação de Estoque"
        onClose={() => setMovItem(null)}
        size="md"
      >
        {movItem && (
          <MovModal item={movItem} onClose={() => setMovItem(null)} />
        )}
      </Modal>
    </div>
  )
}