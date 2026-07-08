import axios from 'axios';
import Constants from 'expo-constants';
import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from './storage';
import { router } from 'expo-router';

const API_PORT = 5000;

function resolveBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;

  // Derive the dev machine's LAN IP from the Metro bundler host, so no
  // manual IP needs to be kept in sync with DHCP changes during development.
  const hostUri = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
  const host = hostUri?.split(':')?.[0];
  if (host) return `http://${host}:${API_PORT}/api`;

  return 'http://10.0.2.2:5000/api';
}

const BASE_URL = resolveBaseUrl();
const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

let isRefreshing = false;
let refreshQueue = [];

function processQueue(error, token = null) {
  refreshQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  refreshQueue = [];
}

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => (res.data?.data !== undefined ? res.data : res),
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => refreshQueue.push({ resolve, reject }))
          .then((token) => { original.headers.Authorization = `Bearer ${token}`; return api(original); });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const refreshToken = await getRefreshToken();
        const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefresh } = res.data.data;
        await saveTokens(accessToken, newRefresh);
        processQueue(null, accessToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (e) {
        processQueue(e, null);
        await clearTokens();
        router.replace('/(auth)/login');
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }
    const err = error.response?.data || {};
    return Promise.reject({ status: error.response?.status, message: err.message || 'Something went wrong', errors: err.errors || [] });
  }
);

export default api;
