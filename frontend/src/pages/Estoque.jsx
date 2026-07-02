import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus, Search, Pencil, Trash2,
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
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {produtos.map(produto => {
              const status = getStatus(produto)
              const estoqueColor = produto.estoque === 0
                ? 'text-red-600' : produto.estoque <= produto.minimo
                ? 'text-yellow-600' : 'text-gray-900'
              return (
                <div key={produto.id}
                  className="bg-white border border-gray-100 rounded-2xl flex flex-col shadow-sm hover:shadow-md transition-shadow">

                  {/* Cabeçalho */}
                  <div className="px-5 pt-5 pb-4 border-b border-gray-100">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-bold text-gray-900 text-sm leading-tight">{produto.nome}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400">{produto.codigo}</span>
                      {produto.categoria && (
                        <>
                          <span className="text-gray-200">·</span>
                          <span className="text-xs text-gray-400">{produto.categoria}</span>
                        </>
                      )}
                    </div>
                    {produto.descricao && (
                      <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">{produto.descricao}</p>
                    )}
                  </div>

                  {/* Métricas */}
                  <div className="px-5 py-4 grid grid-cols-3 divide-x divide-gray-100">
                    <div className="pr-4">
                      <p className="text-xs text-gray-400 mb-1">Estoque</p>
                      <p className={`text-base font-bold ${estoqueColor}`}>{produto.estoque}</p>
                      {produto.minimo > 0 && (
                        <p className="text-xs text-gray-400">mín {produto.minimo}</p>
                      )}
                    </div>
                    <div className="px-4">
                      <p className="text-xs text-gray-400 mb-1">Custo</p>
                      <p className="text-base font-semibold text-gray-700">{formatCurrency(produto.custo)}</p>
                    </div>
                    <div className="pl-4">
                      <p className="text-xs text-gray-400 mb-1">Venda</p>
                      <p className="text-base font-semibold text-gray-900">{formatCurrency(produto.venda)}</p>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="px-5 pb-4 flex items-center gap-2">
                    <button
                      onClick={() => setMovItem(produto)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ArrowDown size={13} /> Entrada
                    </button>
                    <button
                      onClick={() => setMovItem(produto)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                    >
                      <ArrowUp size={13} /> Saída
                    </button>
                    <button
                      title="Editar"
                      onClick={() => setModal({ mode: 'edit', data: produto })}
                      className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      title="Excluir"
                      onClick={() => {
                        if (confirm(`Remover "${produto.nome}" do estoque?`)) remove.mutate(produto.id)
                      }}
                      className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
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