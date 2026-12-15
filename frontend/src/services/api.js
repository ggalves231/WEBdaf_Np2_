import axios from 'axios';

// Endereço do back-end. Pode ser trocado em frontend/.env com VITE_API_URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 20000,
});

// Com login, envia o token (a simulação fica ligada à conta do usuário).
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    // armazenamento indisponível: segue sem token
  }
  return config;
});

export default api;
