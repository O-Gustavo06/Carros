import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  ChevronLeft, ChevronRight, Plus, X, Clock, Car, User, Wrench, Calendar
} from 'lucide-react'
import { agendamentoApi, vehicleApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import { PageSpinner } from '../components/Feedback'
import { formatPlate } from '../lib/utils'

// ── Constantes ────────────────────────────────────────────────────────────────
const HOURS = Array.from({ length: 10 }, (_, i) => i + 8) // 08h–17h
const DAYS_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

const TIPO_OPTIONS = ['Revisão', 'Troca de óleo', 'Alinhamento', 'Balanceamento', 'Freios', 'Suspensão', 'Elétrica', 'Funilaria', 'Outro']
const STATUS_AGEND = ['Agendado', 'Confirmado', 'Em andamento', 'Concluído', 'Cancelado']

// ── Cores mais vibrantes, com fundo sólido e texto branco para destacar no quadro ──
const STATUS_COLORS_AGEND = {
  'Agendado':     'bg-blue-600    text-white border-blue-700   shadow-blue-200',
  'Confirmado':   'bg-emerald-600 text-white border-emerald-700 shadow-emerald-200',
  'Em andamento': 'bg-amber-500   text-white border-amber-600   shadow-amber-200',
  'Concluído':    'bg-slate-500   text-white border-slate-600   shadow-slate-200',
  'Cancelado':    'bg-rose-600    text-white border-rose-700    shadow-rose-200',
}

// Pílula da legenda (fundo claro, texto colorido — mais legível em lista)
const STATUS_LEGEND_COLORS = {
  'Agendado':     'bg-blue-50    text-blue-700    border-blue-300',
  'Confirmado':   'bg-emerald-50 text-emerald-700 border-emerald-300',
  'Em andamento': 'bg-amber-50   text-amber-700   border-amber-300',
  'Concluído':    'bg-slate-100  text-slate-600   border-slate-300',
  'Cancelado':    'bg-rose-50    text-rose-700    border-rose-300',
}

const STATUS_BAR = {
  'Agendado':     'bg-blue-200',
  'Confirmado':   'bg-emerald-200',
  'Em andamento': 'bg-amber-200',
  'Concluído':    'bg-slate-200',
  'Cancelado':    'bg-rose-200',
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function startOfWeek(date) {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
}

function fmtDate(d) {
  return d.toISOString().slice(0, 10)
}

function fmtHour(h) {
  return `${String(h).padStart(2, '0')}:00`
}

// ── Agendamento Card ──────────────────────────────────────────────────────────
function AgendCard({ ag, onClick }) {
  return (
    <button
      onClick={() => onClick(ag)}
      className={`w-full text-left rounded-lg border px-2 py-1.5 text-xs leading-tight shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 ${STATUS_COLORS_AGEND[ag.status] ?? STATUS_COLORS_AGEND['Agendado']}`}
    >
      <div className="flex items-center gap-1 mb-0.5">
        <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_BAR[ag.status] ?? 'bg-blue-200'}`} />
        <span className="font-bold truncate">{ag.hora ?? ag.time}</span>
      </div>
      <p className="font-semibold truncate">{ag.tipo ?? ag.service_type}</p>
      <p className="text-[10px] opacity-80 truncate">
        {ag.veiculo_placa ? formatPlate(ag.veiculo_placa)
          : ag.vehicle?.plate ? formatPlate(ag.vehicle.plate)
          : (ag.veiculo_descricao || ag.cliente_nome) ? `${ag.cliente_nome ?? ''}${ag.cliente_nome && ag.veiculo_descricao ? ' — ' : ''}${ag.veiculo_descricao ?? ''}`
          : '—'}
      </p>
    </button>
  )
}

// ── Form ──────────────────────────────────────────────────────────────────────
function AgendForm({ defaultValues, onSubmit, loading, onDelete }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: defaultValues ?? { status: 'Agendado', hora: '08:00', duracao: 60 }
  })

  const [plateSearch, setPlateSearch] = useState('')
  const [vehicleResults, setVehicleResults] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(defaultValues?.vehicle ?? null)
  // Permite cadastrar o agendamento sem vincular a um veículo da base
  const [skipVehicle, setSkipVehicle] = useState(!defaultValues?.vehicle && !!defaultValues?.cliente_nome)
  const [clienteNome, setClienteNome] = useState(defaultValues?.cliente_nome ?? '')
  const [veiculoLivre, setVeiculoLivre] = useState(defaultValues?.veiculo_descricao ?? '')

  async function searchVehicle() {
    if (!plateSearch.trim()) return
    try {
      const res = await vehicleApi.list({ plate: plateSearch.toUpperCase() })
      setVehicleResults(res.data?.data ?? [])
    } catch { toast.error('Erro ao buscar veículo') }
  }

  return (
    <form onSubmit={handleSubmit(d => onSubmit({
      ...d,
      vehicle_id: skipVehicle ? undefined : selectedVehicle?.id,
      cliente_nome: skipVehicle ? clienteNome : undefined,
      veiculo_descricao: skipVehicle ? veiculoLivre : undefined,
    }))} className="space-y-4">
      {/* Veículo */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Veículo</p>
          <button
            type="button"
            onClick={() => { setSkipVehicle(s => !s); setSelectedVehicle(null); setVehicleResults([]) }}
            className="text-xs font-semibold text-orange-600 hover:text-orange-800"
          >
            {skipVehicle ? 'Buscar veículo cadastrado' : 'Agendar sem placa/veículo'}
          </button>
        </div>

        {skipVehicle ? (
          <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
            <input
              value={clienteNome}
              onChange={e => setClienteNome(e.target.value)}
              placeholder="Nome do cliente (opcional)"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
            />
            <input
              value={veiculoLivre}
              onChange={e => setVeiculoLivre(e.target.value)}
              placeholder="Veículo (ex: Fiat Uno branco, sem placa ainda)"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
            />
            <p className="text-[11px] text-gray-400">Esse agendamento será criado sem vínculo com um veículo cadastrado.</p>
          </div>
        ) : selectedVehicle ? (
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
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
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
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Tipo de serviço</label>
          <select {...register('tipo', { required: true })}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50">
            <option value="">Selecione...</option>
            {TIPO_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Data</label>
          <input type="date" {...register('data', { required: true })}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Horário</label>
          <input type="time" {...register('hora', { required: true })}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50" />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Duração (min)</label>
          <input type="number" step="5" min="5" {...register('duracao')}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Status</label>
          <select {...register('status')}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50">
            {STATUS_AGEND.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Mecânico responsável</label>
          <input {...register('mecanico')} placeholder="Nome do mecânico..."
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50" />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Observações</label>
          <textarea {...register('observacoes')} rows={2} placeholder="Informações adicionais..."
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 resize-none" />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        {onDelete && (
          <button type="button" onClick={onDelete}
            className="text-xs text-red-500 hover:text-red-700 font-semibold transition-colors">
            Excluir agendamento
          </button>
        )}
        <div className="flex gap-3 ml-auto">
          <Button type="submit" disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </div>
    </form>
  )
}

// ── Página Principal ──────────────────────────────────────────────────────────
export default function Agendamentos() {
  const qc = useQueryClient()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [modal, setModal] = useState(null) // null | { mode, data?, prefill? }

  const weekEnd = addDays(weekStart, 6)

  const { data, isLoading } = useQuery({
    queryKey: ['agendamentos', fmtDate(weekStart), fmtDate(weekEnd)],
    queryFn: () => agendamentoApi.list({
      data_inicio: fmtDate(weekStart),
      data_fim: fmtDate(weekEnd),
    }).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form =>
      modal?.data?.id
        ? agendamentoApi.update(modal.data.id, form)
        : agendamentoApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agendamentos'] })
      toast.success(modal?.data?.id ? 'Agendamento atualizado!' : 'Agendamento criado!')
      setModal(null)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao salvar'),
  })

  const remove = useMutation({
    mutationFn: id => agendamentoApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agendamentos'] })
      toast.success('Agendamento removido.')
      setModal(null)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao remover'),
  })

  const agendamentos = data?.data ?? data ?? []

  // Organiza por dia e hora
  const byDayHour = useMemo(() => {
    const map = {}
    agendamentos.forEach(ag => {
      const d = ag.data ?? ag.date
      const h = ag.hora ? ag.hora.slice(0, 2) : (ag.time ? ag.time.slice(0, 2) : '08')
      const key = `${d}_${h}`
      if (!map[key]) map[key] = []
      map[key].push(ag)
    })
    return map
  }, [agendamentos])

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const today = new Date()

  function prevWeek() { setWeekStart(d => addDays(d, -7)) }
  function nextWeek() { setWeekStart(d => addDays(d, 7)) }
  function goToday()  { setWeekStart(startOfWeek(new Date())) }

  function handleCellClick(day, hour) {
    const data = fmtDate(day)
    const hora = fmtHour(hour)
    setModal({ mode: 'create', prefill: { data, hora } })
  }

  return (
    <div>
      <PageHeader
        title="Agendamentos"
        description="Calendário semanal de serviços"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Novo agendamento
          </Button>
        }
      />

      {/* Controles do calendário */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={prevWeek}
              className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500">
              <ChevronLeft size={18} />
            </button>
            <button onClick={nextWeek}
              className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500">
              <ChevronRight size={18} />
            </button>
            <span className="font-bold text-gray-900 ml-2">
              {weekStart.getDate()} de {MONTHS[weekStart.getMonth()]} — {weekEnd.getDate()} de {MONTHS[weekEnd.getMonth()]} de {weekEnd.getFullYear()}
            </span>
          </div>
          <button onClick={goToday}
            className="text-sm text-orange-600 font-semibold hover:text-orange-800 transition-colors px-3 py-1.5 rounded-lg hover:bg-orange-50">
            Hoje
          </button>
        </div>

        {isLoading ? <PageSpinner /> : (
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header dos dias */}
              <div className="grid border-b border-gray-100" style={{ gridTemplateColumns: '64px repeat(7, 1fr)' }}>
                <div className="border-r border-gray-100" />
                {weekDays.map((day, i) => {
                  const isToday = isSameDay(day, today)
                  return (
                    <div key={i} className={`px-3 py-3 text-center border-r border-gray-100 last:border-r-0 ${isToday ? 'bg-orange-200' : ''}`}>
                      <p className={`text-xs font-semibold uppercase tracking-wide ${isToday ? 'text-orange-700' : 'text-gray-400'}`}>
                        {DAYS_LABELS[day.getDay()]}
                      </p>
                      <p className={`text-lg font-bold mt-0.5 leading-none ${isToday ? 'text-orange-800' : 'text-gray-800'}`}>
                        {day.getDate()}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Grade de horários */}
              {HOURS.map(hour => (
                <div key={hour} className="grid border-b border-gray-50 last:border-b-0"
                  style={{ gridTemplateColumns: '64px repeat(7, 1fr)', minHeight: 72 }}>
                  {/* Label da hora */}
                  <div className="border-r border-gray-100 px-2 py-2 flex items-start justify-end pt-2">
                    <span className="text-xs text-gray-400 font-mono">{fmtHour(hour)}</span>
                  </div>
                  {/* Células de cada dia */}
                  {weekDays.map((day, di) => {
                    const key = `${fmtDate(day)}_${String(hour).padStart(2, '0')}`
                    const ags = byDayHour[key] ?? []
                    const isToday = isSameDay(day, today)
                    return (
                      <div
                        key={di}
                        onClick={() => handleCellClick(day, hour)}
                        className={`border-r border-gray-50 last:border-r-0 p-1.5 space-y-1 cursor-pointer transition-colors
                          ${isToday ? 'bg-orange-100 hover:bg-orange-200/70' : 'hover:bg-gray-50'}`}
                      >
                        {ags.map(ag => (
                          <AgendCard
                            key={ag.id}
                            ag={ag}
                            onClick={a => setModal({ mode: 'edit', data: a })}
                          />
                        ))}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Legenda de status */}
      <div className="flex items-center gap-4 mt-4 flex-wrap">
        {Object.entries(STATUS_LEGEND_COLORS).map(([s, cls]) => (
          <span key={s} className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${cls}`}>
            {s}
          </span>
        ))}
      </div>

      {/* Modal */}
      <Modal
        open={!!modal}
        title={modal?.data?.id ? 'Editar agendamento' : 'Novo agendamento'}
        onClose={() => setModal(null)}
        size="lg"
      >
        {modal && (
          <AgendForm
            defaultValues={modal.data ?? modal.prefill}
            onSubmit={d => save.mutate(d)}
            loading={save.isPending}
            onDelete={modal.data?.id ? () => {
              if (confirm('Remover agendamento?')) remove.mutate(modal.data.id)
            } : undefined}
          />
        )}
      </Modal>
    </div>
  )
}