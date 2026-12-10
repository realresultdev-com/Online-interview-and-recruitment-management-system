import api from './api';

export const jobService = {
  list: (params) => api.get('/jobs', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/jobs/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/jobs', payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),
  listSkills: () => api.get('/jobs/skills').then((r) => r.data.data),
  getMyCompany: () => api.get('/companies/me').then((r) => r.data.data),
  saveMyCompany: (payload) => api.put('/companies/me', payload).then((r) => r.data.data),
  uploadCompanyLogo: (formData) =>
    api
      .post('/companies/me/logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data),
  getCompanyTeam: () => api.get('/companies/team').then((r) => r.data.data),
};
