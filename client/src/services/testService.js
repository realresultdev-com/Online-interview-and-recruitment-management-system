import api from './api';

export const testService = {
  listQuestions: (params) => api.get('/questions', { params }).then((r) => r.data.data),
  createQuestion: (payload) => api.post('/questions', payload).then((r) => r.data.data),
  updateQuestion: (id, payload) => api.put(`/questions/${id}`, payload).then((r) => r.data.data),
  deleteQuestion: (id) => api.delete(`/questions/${id}`).then((r) => r.data),
  listTests: (params) => api.get('/tests', { params }).then((r) => r.data.data),
  createTest: (payload) => api.post('/tests', payload).then((r) => r.data.data),
  startTest: (testId, application_id) =>
    api.post(`/tests/${testId}/start`, { application_id }).then((r) => r.data.data),
  recordTabSwitch: (attemptId) =>
    api.post(`/tests/attempts/${attemptId}/tab-switch`).then((r) => r.data.data),
  submitTest: (attemptId, payload) =>
    api.post(`/tests/attempts/${attemptId}/submit`, payload).then((r) => r.data),
};
