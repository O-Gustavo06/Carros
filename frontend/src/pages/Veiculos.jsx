import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useNavigate, Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, History, Search, Fuel, Gauge } from 'lucide-react'
import { vehicleApi, ownerApi, fipeApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { FUEL_OPTIONS, formatPlate, formatMileage } from '../lib/utils'

const FUEL_COLORS = {
  'Gasolina':   'bg-orange-50 text-orange-700',
  'Etanol':     'bg-green-50 text-green-700',
  'Flex':       'bg-teal-50 text-teal-700',
  'Diesel':     'bg-yellow-50 text-yellow-700',
  'GNV':        'bg-blue-50 text-blue-700',
  'Elétrico':   'bg-purple-50 text-purple-700',
  'Híbrido':    'bg-cyan-50 text-cyan-700',
}

function FuelBadge({ fuel }) {
  const cls = FUEL_COLORS[fuel] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cls}`}>
      <Fuel size={10} />
      {fuel}
    </span>
  )
}

function VehicleForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors }, setValue } = useForm({ defaultValues })
  const [fipeSearch, setFipeSearch]     = useState('')
  const [fipeResults, setFipeResults]   = useState([])
  const [searchingFipe, setSearchingFipe] = useState(false)

  const { data: owners } = useQuery({
    queryKey: ['owners-all'],
    queryFn: () => ownerApi.list({ limit: 100 }).then(r => r.data),
  })

  async function handleFipeSearch() {
    if (!fipeSearch.trim()) return
    setSearchingFipe(true)
    try {
      const res = await fipeApi.search({ q: fipeSearch, limit: 10 })
      setFipeResults(res.data?.data ?? [])
    } catch {
      toast.error('Erro ao buscar na FIPE')
    } finally {
      setSearchingFipe(false)
    }
  }

  const fuelNameMap = { 'Álcool': 'Etanol', 'Gás Natural': 'GNV' }

  function applyFipe(item) {
    const fuelName = item.fuel_name ?? ''
    setValue('brand', item.make_name ?? item.make?.name ?? '')
    setValue('model', item.model_name ?? item.model?.name ?? '')
    setValue('year', item.model_year ?? '')
    setValue('fuel', fuelNameMap[fuelName] ?? fuelName)
    setValue('fipe_code', item.price_id ?? '')
    setValue('fipe_model_id', item.model_id ?? '')
    setValue('fipe_price', item.latest_market_price_cents ? (item.latest_market_price_cents / 100).toFixed(2) : '')
    if (item.ref_year && item.ref_month) {
      setValue('fipe_ref_date', `${item.ref_year}-${String(item.ref_month).padStart(2, '0')}`)
    }
    setFipeResults([])
    setFipeSearch('')
  }

  const ownerOptions = owners?.data?.map(o => ({ value: o.id, label: o.name })) ?? []

  function normalizeVehicleForm(data) {
    return {
      ...data,
      owner_id: Number(data.owner_id),
      year:     Number(String(data.year).replace(/\D/g, '')),
      mileage:  Number(String(data.mileage).replace(/\D/g, '')),
      plate:    String(data.plate ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
    }
  }

  return (
    <form onSubmit={handleSubmit(d => onSubmit(normalizeVehicleForm(d)))} className="space-y-5">
      {/* FIPE */}
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">Consulta FIPE (opcional)</p>
        <div className="flex gap-2">
          <input
            value={fipeSearch}
            onChange={e => setFipeSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleFipeSearch())}
            placeholder="Ex: Honda Civic 2020..."
            className="flex-1 border border-orange-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
          />
          <Button type="button" size="sm" onClick={handleFipeSearch} disabled={searchingFipe}>
            {searchingFipe ? 'Buscando...' : 'Buscar'}
          </Button>
        </div>
        {fipeResults.length > 0 && (
          <div className="border border-orange-100 rounded-xl divide-y bg-white max-h-40 overflow-y-auto shadow-sm">
            {fipeResults.map((item, i) => (
              <button key={i} type="button"
                className="w-full text-left px-3 py-2.5 text-sm hover:bg-orange-50 transition-colors"
                onClick={() => applyFipe(item)}>
                <span className="font-semibold">{item.make_name ?? item.make?.name}</span>{' '}
                {item.model_name ?? item.model?.name} — {item.model_year}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Select label="Proprietário" required error={errors.owner_id?.message}
            options={ownerOptions} placeholder="Selecione..."
            {...register('owner_id', { required: 'Campo obrigatório' })} />
          {ownerOptions.length === 0 && (
            <p className="mt-1 text-xs text-amber-600">
              Nenhum proprietário cadastrado.{' '}
              <Link to="/proprietarios" className="underline font-semibold">Cadastrar agora</Link>
            </p>
          )}
        </div>
        <Input label="Placa" required error={errors.plate?.message}
          placeholder="ABC1234 ou ABC1D23" className="uppercase"
          {...register('plate', { required: 'Campo obrigatório' })} />
        <Input label="Marca" required error={errors.brand?.message}
          {...register('brand', { required: 'Campo obrigatório' })} />
        <Input label="Modelo" required error={errors.model?.message}
          {...register('model', { required: 'Campo obrigatório' })} />
        <Input label="Ano" type="number" required error={errors.year?.message}
          {...register('year', { required: 'Campo obrigatório', min: 1950, setValueAs: v => String(v ?? '').replace(/\D/g, '') })} />
        <Select label="Combustível" required error={errors.fuel?.message}
          options={FUEL_OPTIONS} placeholder="Selecione..."
          {...register('fuel', { required: 'Campo obrigatório' })} />
        <Input label="Kilometragem" type="number" required error={errors.mileage?.message}
          {...register('mileage', { required: 'Campo obrigatório', min: 0, setValueAs: v => String(v ?? '').replace(/\D/g, '') })} />
        <Input label="Observações" className="col-span-2" {...register('notes')} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}

export default function Veiculos() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [modal, setModal]   = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles', { plate: search || undefined }],
    queryFn: () => vehicleApi.list(search ? { plate: search } : {}).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form =>
      modal.data?.id ? vehicleApi.update(modal.data.id, form) : vehicleApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      toast.success(modal.data?.id ? 'Veículo atualizado!' : 'Veículo cadastrado!')
      setModal(null)
    },
    onError: e => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: id => vehicleApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      toast.success('Veículo removido.')
    },
    onError: e => toast.error(e.userMessage),
  })

  const vehicles = data?.data ?? []

  return (
    <div>
      <PageHeader
        title="Veículos"
        description="Cadastro e histórico de veículos"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Novo veículo
          </Button>
        }
      />

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Busca */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
            placeholder="Buscar por placa (ex: ABC1234)..."
            value={search}
            onChange={e => setSearch(e.target.value.toUpperCase())}
          />
        </div>

        {isLoading ? <PageSpinner /> : vehicles.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <th className="px-6 py-3 font-medium">Placa</th>
                  <th className="px-6 py-3 font-medium">Veículo</th>
                  <th className="px-6 py-3 font-medium">Combustível</th>
                  <th className="px-6 py-3 font-medium">Km</th>
                  <th className="px-6 py-3 font-medium">Proprietário</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v, i) => (
                  <tr key={v.id}
                    className={`border-b border-gray-50 hover:bg-orange-50/40 transition-colors ${i === vehicles.length - 1 ? 'border-b-0' : ''}`}>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-gray-900 tracking-wider bg-gray-100 px-2.5 py-1 rounded-lg text-xs">
                        {formatPlate(v.plate)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-900">{v.brand} {v.model}</span>
                      <span className="text-gray-400 ml-1.5 text-xs">{v.year}</span>
                    </td>
                    <td className="px-6 py-4"><FuelBadge fuel={v.fuel} /></td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 text-gray-500 text-xs">
                        <Gauge size={12} className="text-gray-400" />
                        {formatMileage(v.mileage)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{v.owner?.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          title="Histórico"
                          onClick={() => navigate(`/veiculos/${v.id}/historico`)}
                          className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                          <History size={14} />
                        </button>
                        <button
                          title="Editar"
                          onClick={() => setModal({ mode: 'edit', data: v })}
                          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
                          <Pencil size={14} />
                        </button>
                        <button
                          title="Remover"
                          onClick={() => { if (confirm('Remover veículo?')) remove.mutate(v.id) }}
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

      <Modal open={!!modal} title={modal?.data?.id ? 'Editar veículo' : 'Novo veículo'}
        onClose={() => setModal(null)} size="lg">
        {modal && (
          <VehicleForm defaultValues={modal.data} onSubmit={d => save.mutate(d)} loading={save.isPending} />
        )}
      </Modal>
    </div>
  )
}