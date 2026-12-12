import api from './api';

export const aiInterviewService = {
  start: (payload) => api.post('/ai-interviews/start', payload).then((r) => r.data.data),
  getMine: (mode) =>
    api.get('/ai-interviews/mine', { params: mode ? { mode } : {} }).then((r) => r.data.data),
  getById: (id) => api.get(`/ai-interviews/${id}`).then((r) => r.data.data),
  submit: (id, answers) =>
    api.post(`/ai-interviews/${id}/submit`, { answers }).then((r) => r.data),
};
