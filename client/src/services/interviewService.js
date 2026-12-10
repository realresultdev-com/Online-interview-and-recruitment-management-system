import api from './api';

export const interviewService = {
  list: (params) => api.get('/interviews', { params }).then((r) => r.data.data),
  schedule: (payload) => api.post('/interviews', payload).then((r) => r.data.data),
  respond: (id, payload) => api.patch(`/interviews/${id}/respond`, payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/interviews/${id}`, payload).then((r) => r.data.data),
  getRoom: (token) => api.get(`/interviews/room/${token}`).then((r) => r.data.data),
  savePrivateNotes: (id, private_notes) =>
    api.patch(`/interviews/${id}/notes`, { private_notes }).then((r) => r.data.data),
  completeSession: (id) => api.post(`/interviews/${id}/complete`).then((r) => r.data.data),
  getAvailability: (interviewerId) =>
    api.get('/interviews/availability', { params: { interviewer_id: interviewerId } }).then((r) => r.data.data),
  saveAvailability: (payload) => api.post('/interviews/availability', payload).then((r) => r.data.data),
  deleteAvailability: (id) => api.delete(`/interviews/availability/${id}`).then((r) => r.data),
  submitFeedback: (payload) => api.post('/feedback', payload).then((r) => r.data.data),
  getScorecard: (applicationId) =>
    api.get(`/feedback/application/${applicationId}/scorecard`).then((r) => r.data.data),
  executeCode: (payload) => api.post('/code/execute', payload).then((r) => r.data.data),
};
