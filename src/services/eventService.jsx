import api from './api';

const eventService = {
  getAll: () => api.get('/events').then((r) => r.data),
  getById: (id) => api.get(`/events/${id}`).then((r) => r.data),
  create: (payload) => api.post('/events', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/events/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/events/${id}`).then((r) => r.data),
  getSeatAvailability: (id) => api.get(`/events/${id}/avai`).then((r) => r.data),
  searchByLocation: (location) =>
    api.get('/events/search/location', { params: { location } }).then((r) => r.data),
  searchByTitle: (title) =>
    api.get('/events/search/title', { params: { title } }).then((r) => r.data),
};

export default eventService;
