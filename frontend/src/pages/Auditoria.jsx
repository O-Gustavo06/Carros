import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search, User, Clock, ChevronDown, ChevronUp,
  CheckCircle2, AlertCircle, Wrench, TrendingUp, Activity
} from 'lucide-react'
import { auditoriaApi } from '../services'
import PageHeader from '../components/PageHeader'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { formatCurrency, formatDate, formatPlate } from '../lib/utils'

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_CFG = {
  'Concluída':    { cls: 'bg-green-50 text-green-700 border-green-200',  icon: CheckCircle2 },
  'Em andamento': { cls: 'bg-blue-50 text-blue-700 border-blue-200',     icon: Wrench       },
  'Aberta':       { cls: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: AlertCircle },
  'Cancelada':    { cls: 'bg-red-50 text-red-600 border-red-200',        icon: AlertCircle  },
}

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG['Aberta']
  const Icon = cfg.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      <Icon size={11} />
      {status}
    </span>
  )
}

// Dot color per status
const STATUS_DOT = {
  'Concluída':    'bg-green-500  border-green-500',
  'Em andamento': 'bg-blue-500   border-blue-500',
  'Aberta':       'bg-yellow-400 border-yellow-400',
  'Cancelada':    'bg-red-400    border-red-400',
}
const STATUS_HEADER = {
  'Concluída':    'bg-green-50/60',
  'Em andamento': 'bg-blue-50/60',
  'Aberta':       'bg-yellow-50/40',
  'Cancelada':    'bg-red-50/40',
}

// ── Card de visita (OS) — timeline ────────────────────────────────────────────
function VisitaCard({ visita, isLast }) {
  const dotCls    = STATUS_DOT[visita.status]    ?? STATUS_DOT['Aberta']
  const headerCls = STATUS_HEADER[visita.status] ?? STATUS_HEADER['Aberta']
  const itemsTotal = (visita.itens ?? []).reduce((s, it) => s + (it.subtotal ?? 0), 0)

  return (
    <div className="flex gap-3">
      {/* Timeline stem */}
      <div className="flex flex-col items-center shrink-0 w-5 pt-1.5">
        <div className={`w-3 h-3 rounded-full border-2 shrink-0 ${dotCls}`} />
        {!isLast && <div className="w-0.5 flex-1 bg-gray-200 mt-1 mb-0" />}
      </div>

      {/* Card */}
      <div className="flex-1 mb-5 rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        {/* Header */}
        <div className={`px-4 py-2.5 flex flex-wrap items-center gap-2 ${headerCls}`}>
          <span className="inline-flex items-center justify-center h-6 px-2 rounded-md bg-white border border-gray-200 text-[11px] font-mono font-bold text-gray-500 shrink-0">
            #{visita.os_id}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-gray-800 text-white text-[10px] font-bold font-mono uppercase tracking-wider shrink-0">
            {formatPlate(visita.placa)}
          </span>
          <span className="text-sm font-semibold text-gray-800 flex-1 min-w-0 truncate">
            {visita.veiculo}
          </span>
          <StatusBadge status={visita.status} />
          <span className="text-xs text-gray-400 flex items-center gap-1 shrink-0">
            <Clock size={11} />
            {formatDate(visita.data_entrada)}
            {visita.data_saida && <span className="ml-0.5">→ {formatDate(visita.data_saida)}</span>}
          </span>
          {(visita.total > 0) && (
            <span className="font-black text-gray-900 text-sm shrink-0">
              {formatCurrency(visita.total)}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="px-4 pt-3 pb-4 bg-white space-y-3">
          {/* Itens */}
          {visita.itens?.length > 0 ? (
            <div>
              <p className="text-[10px] uppercase font-bold text-gray-400 mb-2 tracking-widest flex items-center gap-1.5">
                <Wrench size={10} /> Serviços e Peças
              </p>
              <div className="rounded-lg border border-gray-100 overflow-hidden">
                {visita.itens.map((item, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between px-3 py-2 text-xs ${
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                        item.tipo === 'Peça'
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-orange-50 text-orange-600'
                      }`}>
                        {item.tipo}
                      </span>
                      <span className="text-gray-700 truncate">{item.descricao}</span>
                    </div>
                    <div className="shrink-0 text-right ml-4 text-gray-400 tabular-nums">
                      {item.quantidade}× {formatCurrency(item.valor_unitario)}
                      <span className="ml-2 font-bold text-gray-900">{formatCurrency(item.subtotal)}</span>
                    </div>
                  </div>
                ))}
                {itemsTotal > 0 && (
                  <div className="flex justify-end items-center gap-2 px-3 py-1.5 bg-gray-50 border-t border-gray-100">
                    <span className="text-[10px] uppercase font-semibold text-gray-400">Subtotal dos itens</span>
                    <span className="text-xs font-black text-gray-900">{formatCurrency(itemsTotal)}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-100">
              <AlertCircle size={13} className="text-gray-300 shrink-0" />
              <p className="text-xs text-gray-400 italic">Nenhum serviço ou peça registrado nesta OS.</p>
            </div>
          )}

          {/* Diagnóstico + Observações + KM — grid colorido */}
          {(visita.diagnostico || visita.observacoes || visita.km_entrada) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visita.diagnostico && (
                <div className="px-3 py-2 bg-amber-50 border border-amber-100 rounded-lg">
                  <p className="text-[10px] uppercase font-bold text-amber-600 mb-0.5 tracking-wide">Diagnóstico</p>
                  <p className="text-xs text-amber-900 leading-relaxed">{visita.diagnostico}</p>
                </div>
              )}
              {visita.observacoes && (
                <div className="px-3 py-2 bg-sky-50 border border-sky-100 rounded-lg">
                  <p className="text-[10px] uppercase font-bold text-sky-600 mb-0.5 tracking-wide">Observações</p>
                  <p className="text-xs text-sky-900 leading-relaxed">{visita.observacoes}</p>
                </div>
              )}
              {visita.km_entrada && (
                <div className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg flex items-center gap-2">
                  <Activity size={12} className="text-gray-400 shrink-0" />
                  <p className="text-xs text-gray-600">
                    <span className="font-semibold">KM entrada:</span>{' '}
                    {Number(visita.km_entrada).toLocaleString('pt-BR')} km
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Card do cliente ───────────────────────────────────────────────────────────
function ClienteCard({ cliente }) {
  const [expanded, setExpanded] = useState(false)

  const { data: detalhe, isLoading } = useQuery({
    queryKey: ['auditoria', cliente.id],
    queryFn: () => auditoriaApi.get(cliente.id).then(r => r.data),
    enabled: expanded,
  })

  const historico = expanded
    ? (detalhe?.historico ?? [])
    : (cliente.historico ?? [])

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Cabeçalho do cliente */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full px-6 py-4 flex items-center gap-4 hover:bg-gray-50/60 transition-colors text-left"
      >
        {/* Avatar */}
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
          <User size={18} className="text-orange-500" />
        </div>

        {/* Info principal */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 truncate">{cliente.nome}</p>
          <p className="text-xs text-gray-400 mt-0.5">{cliente.telefone ?? '—'}</p>
        </div>

        {/* Métricas rápidas */}
        <div className="hidden sm:flex items-center gap-6 text-center shrink-0">
          <div>
            <p className="text-lg font-black text-gray-900">{cliente.total_visitas}</p>
            <p className="text-[10px] uppercase text-gray-400 font-semibold">visitas</p>
          </div>
          <div>
            <p className="text-lg font-black text-green-600">{formatCurrency(cliente.total_gasto)}</p>
            <p className="text-[10px] uppercase text-gray-400 font-semibold">total gasto</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-600">
              {cliente.ultima_visita ? formatDate(cliente.ultima_visita) : '—'}
            </p>
            <p className="text-[10px] uppercase text-gray-400 font-semibold">última visita</p>
          </div>
        </div>

        {/* Veículos chips */}
        <div className="hidden lg:flex flex-wrap gap-1.5 max-w-[200px] shrink-0">
          {cliente.veiculos?.map(v => (
            <span key={v.id} className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-600 text-[10px] font-bold font-mono">
              {formatPlate(v.placa)}
            </span>
          ))}
        </div>

        {expanded
          ? <ChevronUp size={16} className="text-gray-400 shrink-0" />
          : <ChevronDown size={16} className="text-gray-400 shrink-0" />
        }
      </button>

      {/* Histórico expandido */}
      {expanded && (
        <div className="border-t border-gray-100">
          {isLoading ? (
            <div className="py-8 text-center text-sm text-gray-400">Carregando histórico...</div>
          ) : historico.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">Nenhuma visita registrada.</div>
          ) : (
            <>
              {/* Barra de resumo do histórico */}
              <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center gap-5">
                <div className="flex items-center gap-1.5">
                  <Clock size={13} className="text-gray-400" />
                  <span className="text-xs font-semibold text-gray-600">
                    {historico.length} visita{historico.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-green-500" />
                  <span className="text-xs font-semibold text-green-600">
                    {formatCurrency(historico.reduce((s, v) => s + (v.total || 0), 0))} em serviços
                  </span>
                </div>
                <span className="ml-auto text-[10px] uppercase font-bold text-gray-400 tracking-widest">
                  Histórico completo
                </span>
              </div>

              {/* Timeline */}
              <div className="px-6 pt-5 pb-2">
                {historico.map((v, i) => (
                  <VisitaCard
                    key={`${v.os_id}-${i}`}
                    visita={v}
                    isLast={i === historico.length - 1}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Auditoria() {
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['auditoria-list', search],
    queryFn: () => auditoriaApi.list({ search, per_page: 30 }).then(r => r.data),
  })

  const clientes = data?.data ?? []

  const totalVisitas   = clientes.reduce((s, c) => s + c.total_visitas, 0)
  const totalGasto     = clientes.reduce((s, c) => s + c.total_gasto, 0)
  const clientesAtivos = clientes.filter(c => c.total_visitas > 0).length

  function handleSearch(e) {
    e.preventDefault()
    setSearch(searchInput)
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Auditoria de Clientes"
        description="Histórico de visitas e serviços realizados por cliente"
      />

      {/* Barra de busca */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Buscar por nome, telefone ou CPF..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
          />
        </div>
        <button type="submit"
          className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors">
          Buscar
        </button>
        {search && (
          <button type="button" onClick={() => { setSearch(''); setSearchInput('') }}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">
            Limpar
          </button>
        )}
      </form>

      {/* Cards de resumo */}
      {!search && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
              <User size={18} className="text-blue-500" />
            </div>
            <p className="text-2xl font-black text-gray-900">{data?.total ?? '—'}</p>
            <p className="text-sm text-gray-500 mt-0.5">Clientes cadastrados</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center mb-3">
              <Clock size={18} className="text-orange-500" />
            </div>
            <p className="text-2xl font-black text-gray-900">{totalVisitas}</p>
            <p className="text-sm text-gray-500 mt-0.5">Visitas registradas</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <TrendingUp size={18} className="text-green-500" />
            </div>
            <p className="text-2xl font-black text-green-600">{formatCurrency(totalGasto)}</p>
            <p className="text-sm text-gray-500 mt-0.5">Total faturado</p>
          </div>
        </div>
      )}

      {/* Lista */}
      {isLoading ? <PageSpinner /> : clientes.length === 0 ? (
        <EmptyState
          icon={User}
          title="Nenhum cliente encontrado"
          description={search ? 'Tente outro termo de busca.' : 'Cadastre clientes no módulo de Proprietários.'}
        />
      ) : (
        <div className="space-y-3">
          {clientes.map(cliente => (
            <ClienteCard key={cliente.id} cliente={cliente} />
          ))}

          {/* Paginação básica */}
          {data?.last_page > 1 && (
            <p className="text-center text-xs text-gray-400 pt-2">
              Exibindo {clientes.length} de {data.total} clientes.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
