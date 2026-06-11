import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('heg_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('heg_token');
      localStorage.removeItem('heg_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  me:    ()            => api.get('/auth/me'),
};

export const toolsApi = {
  getAll:  (params)    => api.get('/tools', { params }),
  getOne:  (id)        => api.get(`/tools/${id}`),
  create:  (data)      => api.post('/tools', data),
  update:  (id, data)  => api.put(`/tools/${id}`, data),
  remove:  (id)        => api.delete(`/tools/${id}`),
};

export const loansApi = {
  getAll:       (params)   => api.get('/loans', { params }),
  getOne:       (id)       => api.get(`/loans/${id}`),
  request:      (data)     => api.post('/loans', data),
  updateStatus: (id, data) => api.patch(`/loans/${id}/status`, data),
  returnLoan:   (id, data) => api.patch(`/loans/${id}/return`, data),
  dashboard:    ()         => api.get('/loans/dashboard'),
};

export const usersApi = {
  getAll:  ()          => api.get('/users'),
  getOne:  (id)        => api.get(`/users/${id}`),
  create:  (data)      => api.post('/users', data),
  update:  (id, data)  => api.put(`/users/${id}`, data),
};

export const auditApi = {
  getLog:         (params) => api.get('/audit', { params }),
  getToolHistory: (id)     => api.get(`/audit/tools/${id}/history`),
};

export default api;
