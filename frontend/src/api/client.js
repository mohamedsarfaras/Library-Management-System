import axios from 'axios';
import { STORAGE_KEYS } from '../utils/constants';

// Real backend. Mock APIs are gone after Phase 9 — everything now goes
// through this client.
export const API_BASE_URL = 'http://localhost:8080';

export const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT (if present) to every request.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally: clear session and bounce to /signin.
// Skip the redirect if we're already on an auth page — avoids a loop
// when a bad login attempt 401s.
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);

      const path = window.location.pathname;
      if (path !== '/signin' && path !== '/signup') {
        window.location.href = '/signin';
      }
    }
    return Promise.reject(err);
  }
);