import api from './api';

export const offerService = {
  list: () => api.get('/offers').then((r) => r.data.data),
  getById: (id) => api.get(`/offers/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/offers', payload).then((r) => r.data.data),
  respond: (id, payload) => api.patch(`/offers/${id}/respond`, payload).then((r) => r.data.data),
  downloadPdf: (id) => api.get(`/offers/${id}/pdf`, { responseType: 'blob' }),
};
