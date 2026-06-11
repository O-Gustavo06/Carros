import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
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
  const [modal, setModal] = useState(null) // null | { mode: 'create'|'edit', data? }

  const { data, isLoading } = useQuery({
    queryKey: ['owners', { search }],
    queryFn: () => ownerApi.list({ search }).then((r) => r.data),
  })

  const save = useMutation({
    mutationFn: (form) =>
      modal.data?.id ? ownerApi.update(modal.data.id, form) : ownerApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['owners'] })
      toast.success(modal.data?.id ? 'Proprietário atualizado!' : 'Proprietário cadastrado!')
      setModal(null)
    },
    onError: (e) => toast.error(e.userMessage),
  })

  const remove = useMutation({
    mutationFn: (id) => ownerApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['owners'] })
      toast.success('Proprietário removido.')
    },
    onError: (e) => toast.error(e.userMessage),
  })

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

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-4 py-3 border-b flex items-center gap-2">
          <Search size={16} className="text-gray-400" />
          <input
            className="flex-1 text-sm outline-none placeholder-gray-400"
            placeholder="Buscar por nome ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? <PageSpinner /> : data?.data?.length === 0 ? <EmptyState /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="px-6 py-3 font-medium">Nome</th>
                <th className="px-6 py-3 font-medium">Telefone</th>
                <th className="px-6 py-3 font-medium">Endereço</th>
                <th className="px-6 py-3 font-medium">Veículos</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data?.data?.map((owner) => (
                <tr key={owner.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-medium text-gray-900">{owner.name}</td>
                  <td className="px-6 py-3 text-gray-600">{owner.phone}</td>
                  <td className="px-6 py-3 text-gray-600">
                    {owner.street}, {owner.number} — {owner.neighborhood}
                    {owner.complement ? ` (${owner.complement})` : ''}
                  </td>
                  <td className="px-6 py-3 text-center">{owner.vehicles_count ?? 0}</td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setModal({ mode: 'edit', data: owner })}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" variant="danger"
                        onClick={() => { if (confirm('Remover proprietário?')) remove.mutate(owner.id) }}>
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

      <Modal
        open={!!modal}
        title={modal?.data?.id ? 'Editar proprietário' : 'Novo proprietário'}
        onClose={() => setModal(null)}
      >
        {modal && (
          <OwnerForm
            defaultValues={modal.data}
            onSubmit={(data) => save.mutate(data)}
            loading={save.isPending}
          />
        )}
      </Modal>
    </div>
  )
}
