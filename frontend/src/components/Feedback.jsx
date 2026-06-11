import { Loader2 } from 'lucide-react'

export function Spinner({ size = 20 }) {
  return <Loader2 size={size} className="animate-spin text-orange-500" />
}

export function PageSpinner() {
  return (
    <div className="flex items-center justify-center h-48">
      <Spinner size={32} />
    </div>
  )
}

export function EmptyState({ message = 'Nenhum registro encontrado.' }) {
  return (
    <div className="text-center py-12 text-gray-400 text-sm">{message}</div>
  )
}
