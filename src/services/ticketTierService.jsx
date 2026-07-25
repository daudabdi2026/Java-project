import api from './api';


const ticketTierService = {
  getByEvent: (eventId) => api.get(`/events/${eventId}/tiers`).then((r) => r.data),
  create: (eventId, payload) => api.post(`/events/${eventId}/tiers`, payload).then((r) => r.data),
  update: (tierId, payload) => api.put(`/tiers/${tierId}`, payload).then((r) => r.data),
  remove: (tierId) => api.delete(`/tiers/${tierId}`).then((r) => r.data),
};

export default ticketTierService;
