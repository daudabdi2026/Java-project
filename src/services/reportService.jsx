import api from './api';

const reportService = {
  getEventRevenue: (eventId) => api.get(`/reports/events/${eventId}/revenue`).then((r) => r.data),
  getOrganizerRevenue: (organizerId) =>
    api.get(`/reports/organizers/${organizerId}/revenue`).then((r) => r.data),
};

export default reportService;
