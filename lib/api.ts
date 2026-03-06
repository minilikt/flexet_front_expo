import axios from 'axios';
import { Platform } from 'react-native';
import { storage } from './storage';

import Constants from 'expo-constants';

// const BASE_URL = 'https://kora-backend-90lo.onrender.com/api'
const BASE_URL = (() => {
  if (!__DEV__) return 'https://kora-backend-90lo.onrender.com/api';

  const debuggerHost = Constants.expoConfig?.hostUri;
  const localhost = debuggerHost?.split(':').shift();

  if (Platform.OS === 'android' && !localhost) {
    return 'http://10.0.2.2:3000/api';
  }

  return localhost ? `http://${localhost}:3000/api` : 'http://localhost:3000/api';
})();

const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use(async (config) => {
  const token = await storage.getItem('accessToken');
  if (token && token !== 'undefined' && token !== 'null') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Help backend identify platform if needed
  config.headers['x-client-type'] = Platform.OS === 'web' ? 'web' : 'mobile';
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 500) {
      console.error('[API Error 500]', {
        url: originalRequest.url,
        method: originalRequest.method,
        data: error.response.data,
        params: originalRequest.params
      });
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = await storage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${BASE_URL}/auth/refresh`, {
            token: refreshToken,
          });
          const { accessToken } = response.data.data;
          await storage.setItem('accessToken', accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh token expired or invalid
          await storage.deleteItem('accessToken');
          await storage.deleteItem('refreshToken');
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
