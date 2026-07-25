import api from './api';

const attendanceService = {
  getAll: () => api.get('/attendence').then((r) => r.data),
  getById: (id) => api.get(`/attendence/${id}`).then((r) => r.data),
  create: (payload) => api.post('/attendence', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/attendence/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/attendence/${id}`).then((r) => r.data),
  checkInByQr: (qrCode) => api.post(`/attendence/checkin/${encodeURIComponent(qrCode)}`).then((r) => r.data),
  getByStatus: (status) => api.get(`/attendence/status/${status}`).then((r) => r.data),
  
  getMy: () => api.get('/attendence/my').then((r) => r.data),
};

export default attendanceService;
