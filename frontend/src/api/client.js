import axios from 'axios';
import { STORAGE_KEYS } from '../utils/constants';

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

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

// Handle global errors
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const backendMessage = err.response?.data?.message || err.response?.data?.error;
    const isLoginRequest = err.config?.url?.includes('/api/auth/login');

    // 401: Unauthorized
    if (status === 401) {
      if (isLoginRequest) {
        // If it's a login attempt, just show the credentials error
        err.message = backendMessage || "Invalid email or password.";
      } else {
        // If it's a real session expiry
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);

        const path = window.location.pathname;
        if (path !== '/signin' && path !== '/signup') {
          window.location.href = '/signin';
        }
        err.message = "Session expired. Please log in again.";
      }
    } 
    // 403: Forbidden
    else if (status === 403) {
      err.message = backendMessage || "You don't have permission to do this.";
    } 
    // 400 / 404 / 500: Use backend message if available
    else if (backendMessage) {
      err.message = backendMessage;
    } 
    else if (status === 500) {
      err.message = "Server error. Please try again later.";
    }

    return Promise.reject(err);
  }
);