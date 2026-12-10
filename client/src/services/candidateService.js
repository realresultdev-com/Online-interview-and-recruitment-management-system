import api from './api';

export const candidateService = {
  getProfile: (userId) =>
    api.get(userId ? `/candidates/profile/${userId}` : '/candidates/profile').then((r) => r.data.data),
  updateProfile: (payload) => api.put('/candidates/profile', payload).then((r) => r.data.data),
  addEducation: (payload) => api.post('/candidates/education', payload).then((r) => r.data.data),
  deleteEducation: (id) => api.delete(`/candidates/education/${id}`).then((r) => r.data),
  addExperience: (payload) => api.post('/candidates/experience', payload).then((r) => r.data.data),
  deleteExperience: (id) => api.delete(`/candidates/experience/${id}`).then((r) => r.data),
  uploadResume: (formData) =>
    api
      .post('/candidates/resumes', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  downloadResume: (resumeId) =>
    api.get(`/candidates/resumes/${resumeId}/download`, { responseType: 'blob' }),
};
