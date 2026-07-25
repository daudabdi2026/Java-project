import axios from 'axios';


const baseURL = 'http://localhost:8080/api';

const api = axios.create({ baseURL });


api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


api.interceptors.response.use(
  (response) => response,
  (error) => {
    
    const status = error.response.status;
    const data = error.response.data;

    let message = 'Something went wrong. Please try again.';
    if (typeof data === 'string' && data.trim()) {
      message = data;
    } else if (data.message) {
      message = data.message;
    } else if (data.error) {
      message = data.error;
    } else if (data && typeof data === 'object') {
      
      const firstFieldMessage = Object.values(data)[0];
      if (typeof firstFieldMessage === 'string') message = firstFieldMessage;
    } else if (!error.response) {
      message = 'Cannot reach the server. Check that the backend is running.';
    }

    if (status === 401) {
      const isAuthCall = error.config.url.includes('/auth/');
      if (!isAuthCall) {
        localStorage.removeItem('token');
        localStorage.removeItem('authUser');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject({ ...error, friendlyMessage: message, status });
  }
);

export default api;
