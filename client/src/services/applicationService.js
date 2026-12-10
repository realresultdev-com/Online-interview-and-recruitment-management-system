import api from './api';

export const applicationService = {
  apply: (payload) => api.post('/applications', payload).then((r) => r.data.data),
  getMine: (params) => api.get('/applications/mine', { params }).then((r) => r.data.data),
  getByJob: (jobId, params) => api.get(`/applications/job/${jobId}`, { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/applications/${id}`).then((r) => r.data.data),
  moveStage: (id, payload) => api.patch(`/applications/${id}/stage`, payload).then((r) => r.data.data),
  bulkMoveStage: (payload) => api.patch('/applications/bulk-stage', payload).then((r) => r.data.data),
  updateNotes: (id, payload) => api.patch(`/applications/${id}/notes`, payload).then((r) => r.data.data),
  exportCsv: (jobId) =>
    api.get(`/applications/job/${jobId}/export`, { responseType: 'blob' }),
};
