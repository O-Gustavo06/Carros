import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search, User, Phone, MapPin, Car } from 'lucide-react'
import { ownerApi } from '../services'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import Input from '../components/Input'
import Modal from '../components/Modal'
import { PageSpinner, EmptyState } from '../components/Feedback'

function OwnerForm({ defaultValues, onSubmit, loading }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input label="Nome completo" required error={errors.name?.message}
            {...register('name', { required: 'Campo obrigatório' })} />
        </div>
        <Input label="Telefone" required error={errors.phone?.message}
          placeholder="(14) 99999-9999"
          {...register('phone', { required: 'Campo obrigatório' })} />
        <div />
        <Input label="Rua" required error={errors.street?.message}
          {...register('street', { required: 'Campo obrigatório' })} />
        <Input label="Número" required error={errors.number?.message}
          {...register('number', { required: 'Campo obrigatório' })} />
        <Input label="Bairro" required error={errors.neighborhood?.message}
          {...register('neighborhood', { required: 'Campo obrigatório' })} />
        <Input label="Complemento" placeholder="Apto, Casa..."
          {...register('complement')} />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}

export default function Proprietarios() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['owners', { search }],
    queryFn: () => ownerApi.list({ search }).then(r => r.data),
  })

  const save = useMutation({
    mutationFn: form =>
      modal.data?.id ? ownerApi.update(modal.data.id, form) : ownerApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['owners'] })
      toast.success(modal.data?.id ? 'Proprietário atualizado!' : 'Proprietário cadastrado!')
      setModal(null)
    },
    onError: e => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: id => ownerApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['owners'] })
      toast.success('Proprietário removido.')
    },
    onError: e => toast.error(e.userMessage),
  })

  const owners = data?.data ?? []

  return (
    <div>
      <PageHeader
        title="Proprietários"
        description="Gerencie os clientes da oficina"
        action={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={16} /> Novo proprietário
          </Button>
        }
      />

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Busca */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
            placeholder="Buscar por nome ou telefone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? <PageSpinner /> : owners.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <th className="px-6 py-3 font-medium">Cliente</th>
                  <th className="px-6 py-3 font-medium">Telefone</th>
                  <th className="px-6 py-3 font-medium">Endereço</th>
                  <th className="px-6 py-3 font-medium text-center">Veículos</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {owners.map((owner, i) => (
                  <tr key={owner.id}
                    className={`border-b border-gray-50 hover:bg-orange-50/40 transition-colors ${i === owners.length - 1 ? 'border-b-0' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-orange-600 font-bold text-xs">
                            {owner.name?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="font-semibold text-gray-900">{owner.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{owner.phone}</td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {owner.street}, {owner.number} — {owner.neighborhood}
                      {owner.complement ? ` (${owner.complement})` : ''}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-semibold">
                        <Car size={11} />
                        {owner.vehicles_count ?? 0}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => setModal({ mode: 'edit', data: owner })}
                          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => { if (confirm('Remover proprietário?')) remove.mutate(owner.id) }}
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

      <Modal open={!!modal} title={modal?.data?.id ? 'Editar proprietário' : 'Novo proprietário'}
        onClose={() => setModal(null)}>
        {modal && (
          <OwnerForm defaultValues={modal.data} onSubmit={d => save.mutate(d)} loading={save.isPending} />
        )}
      </Modal>
    </div>
  )
}