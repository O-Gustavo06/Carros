export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value ?? 0)
}

export function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('pt-BR')
}

export function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('pt-BR')
}

export function formatPlate(plate) {
  if (!plate) return '—'
  const p = plate.toUpperCase().replace('-', '')
  return p.slice(0, 3) + '-' + p.slice(3)
}

export function formatMileage(km) {
  return new Intl.NumberFormat('pt-BR').format(km ?? 0) + ' km'
}

export const STATUS_COLORS = {
  'Aberta': 'bg-blue-100 text-blue-700',
  'Em andamento': 'bg-yellow-100 text-yellow-700',
  'Concluída': 'bg-green-100 text-green-700',
  'Cancelada': 'bg-red-100 text-red-700',
}

export const FUEL_OPTIONS = ['Gasolina', 'Etanol', 'Flex', 'Diesel', 'GNV', 'Elétrico', 'Híbrido']
export const STATUS_OPTIONS = ['Aberta', 'Em andamento', 'Concluída', 'Cancelada']
export const PAYMENT_OPTIONS = ['Dinheiro', 'PIX', 'Cartão de Débito', 'Cartão de Crédito', 'Boleto', 'Outro']
export const ITEM_TYPE_OPTIONS = ['Serviço', 'Peça']
