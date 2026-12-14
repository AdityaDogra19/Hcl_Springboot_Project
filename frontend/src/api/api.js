import axios from 'axios';

// In production set VITE_API_URL (e.g. https://your-backend.up.railway.app/api) in Vercel.
// Falls back to the local backend for development.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8085/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
