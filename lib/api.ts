import axios from 'axios';
import { Platform } from 'react-native';
import { storage } from './storage';

const BASE_URL = Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api';
// const BASE_URL = 'https://flexet-backend-node.onrender.com/api';

const api = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
});

api.interceptors.request.use(async (config) => {
    const token = await storage.getItem('accessToken');
    if (token) {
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
