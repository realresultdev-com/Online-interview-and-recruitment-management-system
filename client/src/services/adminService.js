import api from './api';

export const adminService = {
  getAnalytics: (params) => api.get('/admin/analytics', { params }).then((r) => r.data.data),
  listUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data.data),
  createUser: (payload) => api.post('/admin/users', payload).then((r) => r.data.data),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then((r) => r.data.data),
  listCompanies: (params) => api.get('/companies', { params }).then((r) => r.data.data),
  updateCompany: (id, payload) => api.patch(`/admin/companies/${id}`, payload).then((r) => r.data.data),
  listAuditLogs: (params) => api.get('/admin/audit-logs', { params }).then((r) => r.data.data),
};
