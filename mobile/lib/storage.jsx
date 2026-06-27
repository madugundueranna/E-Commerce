import * as SecureStore from 'expo-secure-store';

const KEYS = { access: 'accessToken', refresh: 'refreshToken' };

export async function saveTokens(access, refresh) {
  await SecureStore.setItemAsync(KEYS.access, access);
  await SecureStore.setItemAsync(KEYS.refresh, refresh);
}
export async function getAccessToken() {
  return SecureStore.getItemAsync(KEYS.access);
}
export async function getRefreshToken() {
  return SecureStore.getItemAsync(KEYS.refresh);
}
export async function clearTokens() {
  await SecureStore.deleteItemAsync(KEYS.access);
  await SecureStore.deleteItemAsync(KEYS.refresh);
}
