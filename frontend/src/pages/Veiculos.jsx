import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useNavigate, Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, History, Search } from 'lucide-react'
import { vehicleApi, ownerApi, fipeApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'
import { FUEL_OPTIONS, formatPlate, formatMileage } from '../lib/utils'

function VehicleForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm({ defaultValues })
  const [fipeSearch, setFipeSearch] = useState('')
  const [fipeResults, setFipeResults] = useState([])
  const [searchingFipe, setSearchingFipe] = useState(false)

  const { data: owners } = useQuery({
    queryKey: ['owners-all'],
    queryFn: () => ownerApi.list({ limit: 100 }).then((r) => r.data),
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

  const fuelNameMap = {
    'Álcool': 'Etanol',
    'Gás Natural': 'GNV',
  }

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

  const ownerOptions = owners?.data?.map((o) => ({ value: o.id, label: o.name })) ?? []

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Busca FipeX */}
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 space-y-3">
        <p className="text-sm font-medium text-orange-800">Consulta FIPE (opcional)</p>
        <div className="flex gap-2">
          <input
            value={fipeSearch}
            onChange={(e) => setFipeSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleFipeSearch())}
            placeholder="Ex: Honda Civic 2020..."
            className="flex-1 border border-orange-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white"
          />
          <Button type="button" size="sm" onClick={handleFipeSearch} disabled={searchingFipe}>
            {searchingFipe ? 'Buscando...' : 'Buscar'}
          </Button>
        </div>
        {fipeResults.length > 0 && (
          <div className="border rounded-lg divide-y bg-white max-h-40 overflow-y-auto">
            {fipeResults.map((item, i) => (
              <button key={i} type="button"
                className="w-full text-left px-3 py-2 text-sm hover:bg-orange-50 transition-colors"
                onClick={() => applyFipe(item)}>
                <span className="font-medium">{item.make_name ?? item.make?.name}</span> {item.model_name ?? item.model?.name} — {item.model_year}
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
              <Link to="/proprietarios" className="underline font-medium">
                Cadastrar agora
              </Link>
            </p>
          )}
        </div>
        <Input label="Placa" required error={errors.plate?.message}
          placeholder="ABC1234 ou ABC1D23"
          className="uppercase"
          {...register('plate', { required: 'Campo obrigatório' })} />
        <Input label="Marca" required error={errors.brand?.message}
          {...register('brand', { required: 'Campo obrigatório' })} />
        <Input label="Modelo" required error={errors.model?.message}
          {...register('model', { required: 'Campo obrigatório' })} />
        <Input label="Ano" type="number" required error={errors.year?.message}
          {...register('year', { required: 'Campo obrigatório', min: 1950 })} />
        <Select label="Combustível" required error={errors.fuel?.message}
          options={FUEL_OPTIONS} placeholder="Selecione..."
          {...register('fuel', { required: 'Campo obrigatório' })} />
        <Input label="Kilometragem" type="number" required error={errors.mileage?.message}
          {...register('mileage', { required: 'Campo obrigatório', min: 0 })} />
        <Input label="Observações" className="col-span-2"
          {...register('notes')} />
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
  const [modal, setModal] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles', { plate: search || undefined }],
    queryFn: () => vehicleApi.list(search ? { plate: search } : {}).then((r) => r.data),
  })

  const save = useMutation({
    mutationFn: (form) =>
      modal.data?.id ? vehicleApi.update(modal.data.id, form) : vehicleApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      toast.success(modal.data?.id ? 'Veículo atualizado!' : 'Veículo cadastrado!')
      setModal(null)
    },
    onError: (e) => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: (id) => vehicleApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      toast.success('Veículo removido.')
    },
    onError: (e) => toast.error(e.userMessage),
  })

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

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-4 py-3 border-b flex items-center gap-2">
          <Search size={16} className="text-gray-400" />
          <input
            className="flex-1 text-sm outline-none placeholder-gray-400"
            placeholder="Buscar por placa (ex: ABC1234)..."
            value={search}
            onChange={(e) => setSearch(e.target.value.toUpperCase())}
          />
        </div>

        {isLoading ? <PageSpinner /> : data?.data?.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="px-6 py-3 font-medium">Placa</th>
                <th className="px-6 py-3 font-medium">Veículo</th>
                <th className="px-6 py-3 font-medium">Combustível</th>
                <th className="px-6 py-3 font-medium">Km</th>
                <th className="px-6 py-3 font-medium">Proprietário</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data?.data?.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono font-bold text-gray-900">{formatPlate(v.plate)}</td>
                  <td className="px-6 py-3">{v.brand} {v.model} <span className="text-gray-400">{v.year}</span></td>
                  <td className="px-6 py-3 text-gray-600">{v.fuel}</td>
                  <td className="px-6 py-3 text-gray-600">{formatMileage(v.mileage)}</td>
                  <td className="px-6 py-3">{v.owner?.name}</td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <Button size="sm" variant="ghost" title="Histórico"
                        onClick={() => navigate(`/veiculos/${v.id}/historico`)}>
                        <History size={14} />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setModal({ mode: 'edit', data: v })}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" variant="danger"
                        onClick={() => { if (confirm('Remover veículo?')) remove.mutate(v.id) }}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={!!modal} title={modal?.data?.id ? 'Editar veículo' : 'Novo veículo'}
        onClose={() => setModal(null)} size="lg">
        {modal && (
          <VehicleForm
            defaultValues={modal.data}
            onSubmit={(data) => save.mutate(data)}
            loading={save.isPending}
          />
        )}
      </Modal>
    </div>
  )
}
