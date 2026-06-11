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
  catalogs: ()                              => api.get('/catalog/catalogs'),
  models: (catalogId)                       => api.get(`/catalog/${catalogId}/models`),
  cars: (catalogId, params)                 => api.get(`/catalog/${catalogId}/cars`, { params }),
  carDetail: (catalogId, carId, params)     => api.get(`/catalog/${catalogId}/cars/${carId}`, { params }),
  carParameters: (catalogId, params)        => api.get(`/catalog/${catalogId}/cars-parameters`, { params }),
  carInfo: (params)                         => api.get('/catalog/car/info', { params }),
  vinValidate: (vin)                        => api.get('/catalog/cars/vin-validator', { params: { vin } }),
  groups: (catalogId, params)               => api.get(`/catalog/${catalogId}/groups`, { params }),
  groupsTree: (catalogId, params)           => api.get(`/catalog/${catalogId}/groups-tree`, { params }),
  groupsSuggest: (catalogId, q)             => api.get(`/catalog/${catalogId}/groups-suggest`, { params: { q } }),
  parts: (catalogId, params)                => api.get(`/catalog/${catalogId}/parts`, { params }),
  schemas: (catalogId, params)              => api.get(`/catalog/${catalogId}/schemas`, { params }),
  price: (code, brand)                      => api.get('/catalog/prices', { params: { code, brand } }),
}
