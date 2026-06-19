import api from '../lib/api'

export const ownerApi = {
  list: (params) => api.get('/owners', { params }),
  get: (id) => api.get(`/owners/${id}`),
  create: (data) => api.post('/owners', data),
  update: (id, data) => api.put(`/owners/${id}`, data),
  remove: (id) => api.delete(`/owners/${id}`),
}

export const vehicleApi = {
  list: (params) => api.get('/vehicles', { params }),
  get: (id) => api.get(`/vehicles/${id}`),
  history: (id) => api.get(`/vehicles/${id}/history`),
  create: (data) => api.post('/vehicles', data),
  update: (id, data) => api.put(`/vehicles/${id}`, data),
  remove: (id) => api.delete(`/vehicles/${id}`),
}

export const serviceOrderApi = {
  list: (params) => api.get('/service-orders', { params }),
  get: (id) => api.get(`/service-orders/${id}`),
  create: (data) => api.post('/service-orders', data),
  update: (id, data) => api.put(`/service-orders/${id}`, data),
  remove: (id) => api.delete(`/service-orders/${id}`),
  addItem: (orderId, data) => api.post(`/service-orders/${orderId}/items`, data),
  updateItem: (orderId, itemId, data) => api.put(`/service-orders/${orderId}/items/${itemId}`, data),
  removeItem: (orderId, itemId) => api.delete(`/service-orders/${orderId}/items/${itemId}`),
}

export const fipeApi = {
  makes: (params) => api.get('/fipe/makes', { params }),
  models: (params) => api.get('/fipe/models', { params }),
  search: (params) => api.get('/fipe/search', { params }),
  fuels: () => api.get('/fipe/fuels'),
  vehicleTypes: () => api.get('/fipe/vehicle-types'),
  price: (params) => api.get('/fipe/price', { params }),
}

export const catalogApi = {
  catalogs: ()                          => api.get('/catalog/catalogs'),
  models: (catalogId)                   => api.get(`/catalog/${catalogId}/models`),
  cars: (catalogId, params)             => api.get(`/catalog/${catalogId}/cars`, { params }),
  carDetail: (catalogId, carId, params) => api.get(`/catalog/${catalogId}/cars/${carId}`, { params }),
  carParameters: (catalogId, params)    => api.get(`/catalog/${catalogId}/cars-parameters`, { params }),
  carInfo: (params)                     => api.get('/catalog/car/info', { params }),
  vinValidate: (vin)                    => api.get('/catalog/cars/vin-validator', { params: { vin } }),
  groups: (catalogId, params)           => api.get(`/catalog/${catalogId}/groups`, { params }),
  groupsTree: (catalogId, params)       => api.get(`/catalog/${catalogId}/groups-tree`, { params }),
  groupsSuggest: (catalogId, q)         => api.get(`/catalog/${catalogId}/groups-suggest`, { params: { q } }),
  parts: (catalogId, params)            => api.get(`/catalog/${catalogId}/parts`, { params }),
  schemas: (catalogId, params)          => api.get(`/catalog/${catalogId}/schemas`, { params }),
  price: (code, brand)                  => api.get('/catalog/prices', { params: { code, brand } }),
}

// ── Novos ─────────────────────────────────────────────────────────────────────

export const orcamentoApi = {
  list:       (params)          => api.get('/orcamentos', { params }),
  get:        (id)              => api.get(`/orcamentos/${id}`),
  create:     (data)            => api.post('/orcamentos', data),
  update:     (id, data)        => api.put(`/orcamentos/${id}`, data),
  remove:     (id)              => api.delete(`/orcamentos/${id}`),
  addItem:    (id, data)        => api.post(`/orcamentos/${id}/items`, data),
  removeItem: (id, itemId)      => api.delete(`/orcamentos/${id}/items/${itemId}`),
  converter:  (id)              => api.post(`/orcamentos/${id}/converter`),
}

export const agendamentoApi = {
  list:   (params)       => api.get('/agendamentos', { params }),
  get:    (id)           => api.get(`/agendamentos/${id}`),
  create: (data)         => api.post('/agendamentos', data),
  update: (id, data)     => api.put(`/agendamentos/${id}`, data),
  remove: (id)           => api.delete(`/agendamentos/${id}`),
}

export const estoqueApi = {
  list:        (params)        => api.get('/estoque', { params }),
  get:         (id)            => api.get(`/estoque/${id}`),
  create:      (data)          => api.post('/estoque', data),
  update:      (id, data)      => api.put(`/estoque/${id}`, data),
  remove:      (id)            => api.delete(`/estoque/${id}`),
  movimentar:  (id, data)      => api.post(`/estoque/${id}/movimentar`, data),
  historico:   (id)            => api.get(`/estoque/${id}/historico`),
}

export const lancamentoApi = {
  list:   (params)       => api.get('/lancamentos', { params }),
  create: (data)         => api.post('/lancamentos', data),
  update: (id, data)     => api.put(`/lancamentos/${id}`, data),
  remove: (id)           => api.delete(`/lancamentos/${id}`),
}

export const fornecedorApi = {
  list:   (params)       => api.get('/fornecedores', { params }),
  get:    (id)           => api.get(`/fornecedores/${id}`),
  create: (data)         => api.post('/fornecedores', data),
  update: (id, data)     => api.put(`/fornecedores/${id}`, data),
  remove: (id)           => api.delete(`/fornecedores/${id}`),
}

export const compraApi = {
  list:   (params)       => api.get('/compras', { params }),
  get:    (id)           => api.get(`/compras/${id}`),
  create: (data)         => api.post('/compras', data),
  remove: (id)           => api.delete(`/compras/${id}`),
}

export const dashboardApi = {
  get: () => api.get('/dashboard'),
}

export const auditoriaApi = {
  list: (params) => api.get('/auditoria', { params }),
  get: (id) => api.get(`/auditoria/${id}`),
}