import axios from 'axios';
import { STORAGE_KEYS } from '../utils/constants';

// Real backend (per PROJECT_NOTES.md). Not used yet — mock APIs return
// Promises directly. When Phase 9 arrives, swap the mock bodies for
// `client.get(...)` etc.
export const API_BASE_URL = 'http://localhost:8080';

export const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
      // Let the app handle redirect on next render
    }
    return Promise.reject(err);
  }
);