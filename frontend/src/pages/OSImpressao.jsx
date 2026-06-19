import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Printer, ArrowLeft, Building2 } from 'lucide-react'
import { serviceOrderApi } from '../services'
import { PageSpinner } from '../components/Feedback'
import { formatCurrency, formatDateTime, formatPlate, formatMileage } from '../lib/utils'
import { useRef, useState } from 'react'

// ── Configurações da oficina (pode virar um Settings futuramente) ─────────────
const OFICINA_DEFAULT = {
  nome: 'Auto Center',
  endereco: 'Rua das Flores, 123 — Centro',
  cidade: 'Marília — SP',
  telefone: '(14) 99999-9999',
  cnpj: '',
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #os-print-area, #os-print-area * { visibility: visible !important; }
  #os-print-area {
    position: fixed !important;
    top: 0; left: 0;
    width: 100%;
    padding: 32px !important;
    background: white !important;
  }
  .no-print { display: none !important; }
}
`

function PrintSheet({ os, oficina }) {
  const items   = os.items   ?? []
  const total   = os.total   ?? 0
  const pecas   = items.filter(i => i.type === 'Peça')
  const servicos = items.filter(i => i.type === 'Serviço')
  const totalPecas    = pecas.reduce((s, i) => s + Number(i.subtotal ?? 0), 0)
  const totalServicos = servicos.reduce((s, i) => s + Number(i.subtotal ?? 0), 0)

  return (
    <div id="os-print-area" className="bg-white font-sans text-gray-900 text-sm leading-relaxed">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between pb-5 border-b-2 border-gray-900">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">{oficina.nome}</h1>
          <p className="text-gray-500 text-xs mt-1">{oficina.endereco}</p>
          <p className="text-gray-500 text-xs">{oficina.cidade}</p>
          <p className="text-gray-500 text-xs">{oficina.telefone}</p>
          {oficina.cnpj && <p className="text-gray-400 text-xs mt-1">CNPJ: {oficina.cnpj}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">Ordem de Serviço</p>
          <p className="text-4xl font-black text-orange-500 leading-none mt-1">#{os.id}</p>
          <p className="text-xs text-gray-400 mt-2">Abertura: {formatDateTime(os.opened_at)}</p>
          {os.closed_at && <p className="text-xs text-gray-400">Encerramento: {formatDateTime(os.closed_at)}</p>}
          <span className={`inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-bold border ${
            os.status === 'Concluída'    ? 'bg-green-50  text-green-700  border-green-300' :
            os.status === 'Em andamento' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
            os.status === 'Cancelada'    ? 'bg-red-50    text-red-700    border-red-300' :
                                           'bg-blue-50   text-blue-700   border-blue-300'
          }`}>{os.status}</span>
        </div>
      </div>

      {/* Veículo + Cliente */}
      <div className="grid grid-cols-2 gap-6 py-5 border-b border-gray-200">
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-3">Dados do Veículo</p>
          <div className="space-y-1.5">
            <Row label="Placa"       value={<span className="font-mono font-black text-gray-900">{formatPlate(os.vehicle?.plate)}</span>} />
            <Row label="Marca"       value={os.vehicle?.brand} />
            <Row label="Modelo"      value={os.vehicle?.model} />
            <Row label="Ano"         value={os.vehicle?.year} />
            <Row label="Combustível" value={os.vehicle?.fuel} />
            {os.mileage_at_entry && (
              <Row label="Km entrada" value={`${Number(os.mileage_at_entry).toLocaleString('pt-BR')} km`} />
            )}
          </div>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-3">Dados do Cliente</p>
          <div className="space-y-1.5">
            <Row label="Nome"     value={os.vehicle?.owner?.name} />
            <Row label="Telefone" value={os.vehicle?.owner?.phone} />
            {os.vehicle?.owner?.street && (
              <Row label="Endereço" value={`${os.vehicle.owner.street}, ${os.vehicle.owner.number}`} />
            )}
            {os.vehicle?.owner?.neighborhood && (
              <Row label="Bairro" value={os.vehicle.owner.neighborhood} />
            )}
          </div>
        </div>
      </div>

      {/* Diagnóstico */}
      {os.diagnosis && (
        <div className="py-4 border-b border-gray-200">
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-1">Diagnóstico / Reclamação do cliente</p>
          <p className="text-gray-700">{os.diagnosis}</p>
        </div>
      )}

      {/* Observações */}
      {os.notes && (
        <div className="py-4 border-b border-gray-200">
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-1">Observações internas</p>
          <p className="text-gray-600 text-xs">{os.notes}</p>
        </div>
      )}

      {/* Itens — Serviços */}
      {servicos.length > 0 && (
        <div className="py-4">
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-2">Serviços executados</p>
          <ItemTable items={servicos} />
        </div>
      )}

      {/* Itens — Peças */}
      {pecas.length > 0 && (
        <div className="py-4 border-t border-gray-100">
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-2">Peças utilizadas</p>
          <ItemTable items={pecas} />
        </div>
      )}

      {/* Totais */}
      <div className="border-t-2 border-gray-900 pt-4 mt-2">
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            {servicos.length > 0 && (
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal serviços</span>
                <span>{formatCurrency(totalServicos)}</span>
              </div>
            )}
            {pecas.length > 0 && (
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal peças</span>
                <span>{formatCurrency(totalPecas)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black border-t border-gray-300 pt-2">
              <span>TOTAL</span>
              <span className="text-orange-600 text-lg">{formatCurrency(total)}</span>
            </div>
            {os.payment_method && (
              <div className="flex justify-between text-xs text-gray-500">
                <span>Forma de pagamento</span>
                <span className="font-semibold">{os.payment_method}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assinaturas */}
      <div className="grid grid-cols-2 gap-12 mt-16 pt-8">
        <div>
          <div className="border-t border-gray-400 pt-2">
            <p className="text-xs text-gray-500 text-center">Responsável pela oficina</p>
            <p className="text-xs text-gray-400 text-center mt-0.5">{oficina.nome}</p>
          </div>
        </div>
        <div>
          <div className="border-t border-gray-400 pt-2">
            <p className="text-xs text-gray-500 text-center">Assinatura do cliente</p>
            <p className="text-xs text-gray-400 text-center mt-0.5">{os.vehicle?.owner?.name}</p>
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="mt-8 pt-4 border-t border-gray-200 text-center">
        <p className="text-xs text-gray-400">
          {oficina.nome} · {oficina.telefone} · {oficina.cidade}
        </p>
        <p className="text-xs text-gray-300 mt-0.5">Documento gerado em {new Date().toLocaleString('pt-BR')}</p>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  if (!value) return null
  return (
    <div className="flex gap-2">
      <span className="text-gray-400 text-xs w-24 flex-shrink-0 pt-0.5">{label}:</span>
      <span className="text-gray-800 text-xs font-medium">{value}</span>
    </div>
  )
}

function ItemTable({ items }) {
  return (
    <table className="w-full text-xs border-collapse">
      <thead>
        <tr className="border-b border-gray-200 text-gray-400">
          <th className="text-left py-1.5 font-semibold uppercase tracking-wide">Descrição</th>
          <th className="text-right py-1.5 font-semibold uppercase tracking-wide w-12">Qtd</th>
          <th className="text-right py-1.5 font-semibold uppercase tracking-wide w-24">Unit.</th>
          <th className="text-right py-1.5 font-semibold uppercase tracking-wide w-24">Subtotal</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {items.map(item => (
          <tr key={item.id}>
            <td className="py-2 text-gray-700">{item.description}</td>
            <td className="py-2 text-right text-gray-600">{item.quantity}</td>
            <td className="py-2 text-right text-gray-600">{formatCurrency(item.unit_price)}</td>
            <td className="py-2 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ── Página ────────────────────────────────────────────────────────────────────
export default function OSImpressao() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [oficina, setOficina] = useState(OFICINA_DEFAULT)
  const [editingOficina, setEditingOficina] = useState(false)

  const { data: os, isLoading } = useQuery({
    queryKey: ['service-order', String(id)],
    queryFn: () => serviceOrderApi.get(id).then(r => r.data),
  })

  function handlePrint() {
    window.print()
  }

  if (isLoading) return <PageSpinner />
  if (!os) return <div className="p-8 text-gray-400">OS não encontrada.</div>

  return (
    <>
      <style>{PRINT_CSS}</style>

      {/* Barra de controles — some no print */}
      <div className="no-print bg-gray-900 text-white px-6 py-3 flex items-center justify-between sticky top-0 z-10 shadow-lg">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-300 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <span className="font-semibold">OS #{os.id} — Impressão</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setEditingOficina(v => !v)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm transition-colors">
            <Building2 size={14} />
            {editingOficina ? 'Fechar configurações' : 'Dados da oficina'}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-sm font-semibold transition-colors shadow-sm">
            <Printer size={14} />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Painel de dados da oficina */}
      {editingOficina && (
        <div className="no-print bg-gray-800 text-white px-6 py-4 border-t border-gray-700">
          <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-3">Dados da oficina (aparece no documento)</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { key: 'nome',      label: 'Nome da oficina' },
              { key: 'endereco',  label: 'Endereço' },
              { key: 'cidade',    label: 'Cidade — UF' },
              { key: 'telefone',  label: 'Telefone' },
              { key: 'cnpj',      label: 'CNPJ (opcional)' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="text-xs text-gray-400 block mb-1">{label}</label>
                <input
                  value={oficina[key]}
                  onChange={e => setOficina(prev => ({ ...prev, [key]: e.target.value }))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview do documento */}
      <div className="no-print bg-gray-100 min-h-screen py-8 px-4">
        <div className="max-w-3xl mx-auto bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-200 p-10">
          <PrintSheet os={os} oficina={oficina} />
        </div>
      </div>

      {/* Área de impressão oculta */}
      <div className="hidden print:block p-8">
        <PrintSheet os={os} oficina={oficina} />
      </div>
    </>
  )
}