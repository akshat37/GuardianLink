import axios from 'axios';
import { env } from '../env';
import type { User, TokenResponse, Contact, ContactCreate } from '../types/user';
import type { SosEvent } from '../types/sos';
import type { LocationSnapshot } from '../types/location';

export const api = axios.create({
  baseURL: `${env.VITE_API_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gl_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('gl_token');
      localStorage.removeItem('gl_user');
      localStorage.removeItem('gl_rider_id');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  sendOtp: (phone: string) =>
    api.post<{ message: string; session_id: string }>('/auth/send-otp', { phone }),
  verifyOtp: (phone: string, otp: string, sessionId: string) =>
    api.post<TokenResponse>('/auth/verify-otp', { phone, otp, session_id: sessionId }),
  getMe: () => api.get<User>('/auth/me'),
};

export const sosApi = {
  getHistory: (page = 1, limit = 20) =>
    api.get<SosEvent[]>('/sos/history', { params: { page, limit } }),
  resolve: (sosId: string) => api.put<SosEvent>(`/sos/${sosId}/resolve`),
};

export const locationApi = {
  getLatest: (riderId: string) =>
    api.get<LocationSnapshot>(`/location/latest/${riderId}`),
};

export const profileApi = {
  update: (name: string) => api.put<User>('/auth/me', { name }),
};

export const contactsApi = {
  list: () => api.get<Contact[]>('/users/contacts'),
  add: (data: ContactCreate) => api.post<Contact>('/users/contacts', data),
  update: (id: string, data: ContactCreate) => api.put<Contact>(`/users/contacts/${id}`, data),
  remove: (id: string) => api.delete(`/users/contacts/${id}`),
};
