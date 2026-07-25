import api from './api';

const ticketService = {
  getAll: () => api.get('/tickets').then((r) => r.data),
  getById: (id) => api.get(`/tickets/${id}`).then((r) => r.data),
  create: (payload) => api.post('/tickets', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/tickets/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/tickets/${id}`).then((r) => r.data),
  
  buy: (payload) => api.post('/tickets/buy', payload).then((r) => r.data),
  validateByQr: (qrCode) => api.get(`/tickets/validate/${encodeURIComponent(qrCode)}`).then((r) => r.data),
  getMy: () => api.get('/tickets/my').then((r) => r.data),
  getByStatus: (status) => api.get(`/tickets/status/${status}`).then((r) => r.data),
};

export default ticketService;
