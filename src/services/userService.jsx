import api from './api';

const userService = {
  getAll: () => api.get('/users').then((r) => r.data),
  getById: (id) => api.get(`/users/${id}`).then((r) => r.data),
  create: (payload) => api.post('/users', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/users/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/users/${id}`).then((r) => r.data),
  getByRole: (role) => api.get(`/users/role/${role}`).then((r) => r.data),
};

export default userService;
