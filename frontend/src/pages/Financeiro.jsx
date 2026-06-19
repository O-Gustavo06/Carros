import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  TrendingUp, TrendingDown, DollarSign, ClipboardCheck,
  Calendar, ChevronLeft, ChevronRight, Plus, X
} from 'lucide-react'
import { lancamentoApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { PageSpinner } from '../components/Feedback'
import { formatCurrency } from '../lib/utils'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'

const MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

const FORMAS_PAG = ['Dinheiro','PIX','Cartão de Débito','Cartão de Crédito','Boleto','Outro']
const CATEGORIAS_REC = ['OS','Outro']
const CATEGORIAS_DESP = ['Compra','Aluguel','Salário','Serviços','Outro']

function StatCard({ icon: Icon, label, value, sub, color, light }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${light} mb-3`}>
        <Icon size={18} className={color} />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 shadow-lg rounded-xl px-4 py-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-bold" style={{ color: p.color }}>{formatCurrency(p.value)}</p>
      ))}
    </div>
  )
}

function LancamentoForm({ onSubmit, loading, onClose }) {
  const { register, handleSubmit, watch } = useForm({
    defaultValues: { tipo: 'receita', data: new Date().toISOString().slice(0, 10) }
  })
  const tipo = watch('tipo')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Tipo</label>
          <div className="flex gap-2">
            {['receita', 'despesa'].map(t => (
              <label key={t} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border cursor-pointer text-sm font-semibold transition-colors ${
                tipo === t
                  ? t === 'receita' ? 'bg-green-500 text-white border-green-500' : 'bg-red-500 text-white border-red-500'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>
                <input type="radio" value={t} {...register('tipo')} className="hidden" />
                {t === 'receita' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Categoria</label>
          <select {...register('categoria')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50">
            {(tipo === 'receita' ? CATEGORIAS_REC : CATEGORIAS_DESP).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Data</label>
          <input type="date" {...register('data', { required: true })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Descrição</label>
          <input {...register('descricao', { required: true })} placeholder="Ex: OS #42 — João Silva" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Valor (R$)</label>
          <input type="number" step="0.01" min="0.01" {...register('valor', { required: true, min: 0.01, valueAsNumber: true })} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50" />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 block mb-1.5">Forma de pagamento</label>
          <select {...register('forma_pagamento')} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50">
            <option value="">—</option>
            {FORMAS_PAG.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
      </div>
    </form>
  )
}

export default function Financeiro() {
  const qc = useQueryClient()
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth())
  const [ano, setAno] = useState(now.getFullYear())
  const [modal, setModal] = useState(false)

  function prevMonth() { if (mes === 0) { setMes(11); setAno(a => a - 1) } else setMes(m => m - 1) }
  function nextMonth() { if (mes === 11) { setMes(0); setAno(a => a + 1) } else setMes(m => m + 1) }

  const { data, isLoading } = useQuery({
    queryKey: ['lancamentos', mes, ano],
    queryFn: () => lancamentoApi.list({ mes: mes + 1, ano, limit: 500 }).then(r => r.data),
  })

  const lancamentos = data?.data ?? []

  const receitaMes  = useMemo(() => lancamentos.filter(l => l.tipo === 'receita').reduce((s, l) => s + Number(l.valor), 0), [lancamentos])
  const despesaMes  = useMemo(() => lancamentos.filter(l => l.tipo === 'despesa').reduce((s, l) => s + Number(l.valor), 0), [lancamentos])
  const lucroMes    = receitaMes - despesaMes

  const porDia = useMemo(() => {
    const dias = new Date(ano, mes + 1, 0).getDate()
    const map = {}
    for (let d = 1; d <= dias; d++) map[d] = { dia: String(d), receita: 0, despesa: 0 }
    lancamentos.forEach(l => {
      const d = new Date(l.data).getDate()
      if (map[d]) map[d][l.tipo] = (map[d][l.tipo] ?? 0) + Number(l.valor)
    })
    return Object.values(map).filter(e => e.receita > 0 || e.despesa > 0)
  }, [lancamentos, mes, ano])

  const save = useMutation({
    mutationFn: form => lancamentoApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Lançamento registrado!')
      setModal(false)
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao salvar'),
  })

  const remove = useMutation({
    mutationFn: id => lancamentoApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Lançamento removido.')
    },
    onError: e => toast.error(e?.userMessage ?? 'Erro ao remover'),
  })

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Financeiro"
        description="Receitas, despesas e fluxo de caixa"
        action={<Button onClick={() => setModal(true)}><Plus size={16} /> Lançamento manual</Button>}
      />

      {/* Navegação de mês */}
      <div className="flex items-center gap-3">
        <button onClick={prevMonth} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500"><ChevronLeft size={18} /></button>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-2 min-w-[180px] text-center">
          <p className="font-bold text-gray-900">{MONTHS[mes]}</p>
          <p className="text-xs text-gray-400">{ano}</p>
        </div>
        <button onClick={nextMonth} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-gray-500"><ChevronRight size={18} /></button>
      </div>

      {isLoading ? <PageSpinner /> : (
        <>
          {/* Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <StatCard icon={TrendingUp}   label="Receitas do mês"  value={formatCurrency(receitaMes)} sub={`${lancamentos.filter(l=>l.tipo==='receita').length} lançamentos`} color="text-green-600"  light="bg-green-50"  />
            <StatCard icon={TrendingDown} label="Despesas do mês"  value={formatCurrency(despesaMes)} sub={`${lancamentos.filter(l=>l.tipo==='despesa').length} lançamentos`} color="text-red-500"    light="bg-red-50"    />
            <StatCard icon={DollarSign}   label="Saldo do mês"     value={formatCurrency(lucroMes)}   sub="receitas − despesas" color={lucroMes >= 0 ? 'text-emerald-600' : 'text-red-600'} light={lucroMes >= 0 ? 'bg-emerald-50' : 'bg-red-50'} />
          </div>

          {/* Gráfico por dia */}
          {porDia.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-800 mb-4">Fluxo diário — {MONTHS[mes]} {ano}</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={porDia} barSize={12}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="dia" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={52} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
                  <Bar dataKey="receita" name="Receita" fill="#22c55e" radius={[4,4,0,0]} />
                  <Bar dataKey="despesa" name="Despesa" fill="#f87171" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Tabela de lançamentos */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Lançamentos — {MONTHS[mes]} {ano}</h2>
              <span className="text-xs text-gray-400">{lancamentos.length} registros</span>
            </div>
            {lancamentos.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">Nenhum lançamento neste período.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-50">
                      <th className="px-6 py-3">Tipo</th>
                      <th className="px-6 py-3">Categoria</th>
                      <th className="px-6 py-3">Descrição</th>
                      <th className="px-6 py-3">Data</th>
                      <th className="px-6 py-3">Pagamento</th>
                      <th className="px-6 py-3 text-right">Valor</th>
                      <th className="px-6 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {lancamentos.map((l, i) => (
                      <tr key={l.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${i === lancamentos.length - 1 ? 'border-b-0' : ''}`}>
                        <td className="px-6 py-3">
                          <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold ${
                            l.tipo === 'receita' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                          }`}>
                            {l.tipo === 'receita' ? <TrendingUp size={11}/> : <TrendingDown size={11}/>}
                            {l.tipo.charAt(0).toUpperCase() + l.tipo.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-gray-500 text-xs">{l.categoria}</td>
                        <td className="px-6 py-3 text-gray-700 max-w-[250px] truncate">{l.descricao}</td>
                        <td className="px-6 py-3 text-gray-400 text-xs">{new Date(l.data).toLocaleDateString('pt-BR')}</td>
                        <td className="px-6 py-3 text-gray-400 text-xs">{l.forma_pagamento ?? '—'}</td>
                        <td className={`px-6 py-3 text-right font-bold ${l.tipo === 'receita' ? 'text-green-600' : 'text-red-500'}`}>
                          {l.tipo === 'receita' ? '+' : '-'} {formatCurrency(l.valor)}
                        </td>
                        <td className="px-6 py-3">
                          {!l.referencia_tipo && (
                            <button onClick={() => { if (confirm('Remover lançamento?')) remove.mutate(l.id) }}
                              className="p-1.5 rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors">
                              <X size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 bg-gray-50">
                      <td colSpan={5} className="px-6 py-3 text-right font-semibold text-gray-700 text-sm">Saldo do mês</td>
                      <td className={`px-6 py-3 text-right font-black text-base ${lucroMes >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {formatCurrency(lucroMes)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal open={modal} title="Novo Lançamento" onClose={() => setModal(false)} size="md">
        <LancamentoForm onSubmit={d => save.mutate(d)} loading={save.isPending} onClose={() => setModal(false)} />
      </Modal>
    </div>
  )
}

