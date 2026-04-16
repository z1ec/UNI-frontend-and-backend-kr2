import axios from 'axios';

const getBaseURL = () => {
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:3000';
  }
  return `http://${window.location.hostname}:3000`;
};

const apiClient = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  }
});

// Перехватчик запросов для добавления Access Token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Перехватчик ответов для обработки 401 и обновления токена
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // Если ошибка 401 и это не запрос на обновление и мы еще не пробовали обновиться
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url.includes('/auth/refresh')) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        // Нет рефреш токена, перенаправляем на логин
        window.location = '/login';
        return Promise.reject(error);
      }
      try {
        const response = await axios.post(`${getBaseURL()}/api/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Обновить не удалось, чистим токены и на логин
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  // Аутентификация
  register: (userData) => apiClient.post('/api/auth/register', userData).then(res => res.data),
  login: (credentials) => apiClient.post('/api/auth/login', credentials).then(res => res.data),
  getCurrentUser: () => apiClient.get('/api/auth/me').then(res => res.data),

  // Товары (без изменений в названиях методов, но теперь они будут использовать перехватчик)
  getProducts: async () => {
    const response = await apiClient.get('/api/products');
    return response.data;
  },
  getProductById: async (id) => {
    const response = await apiClient.get(`/api/products/${id}`);
    return response.data;
  },
  createProduct: async (product) => {
    const response = await apiClient.post('/api/products', product);
    return response.data;
  },
  updateProduct: async (id, product) => {
    const response = await apiClient.put(`/api/products/${id}`, product);
    return response.data;
  },
  deleteProduct: async (id) => {
    const response = await apiClient.delete(`/api/products/${id}`);
    return response.data;
  },

  // Пользователи (для администратора)
  getUsers: () => apiClient.get('/api/users').then(res => res.data),
  getUserById: (id) => apiClient.get(`/api/users/${id}`).then(res => res.data),
  updateUser: (id, userData) => apiClient.put(`/api/users/${id}`, userData).then(res => res.data),
  deleteUser: (id) => apiClient.delete(`/api/users/${id}`).then(res => res.data),
};