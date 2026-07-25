import api from './api';

const paymentService = {
  getAll: () => api.get('/payments').then((r) => r.data),
  getById: (id) => api.get(`/payments/${id}`).then((r) => r.data),
  create: (payload) => api.post('/payments', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/payments/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/payments/${id}`).then((r) => r.data),
  refund: (id) => api.post(`/payments/${id}/refund`).then((r) => r.data),
  getMy: () => api.get('/payments/my').then((r) => r.data),
  getByStatus: (status) => api.get(`/payments/status/${status}`).then((r) => r.data),
};

export default paymentService;
