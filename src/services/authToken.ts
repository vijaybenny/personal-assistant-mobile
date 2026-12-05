import * as SecureStore from 'expo-secure-store';
import { clearCachedProfile } from './profileCache';

const TOKEN_KEY = 'personal-assistant-auth-token';

export function getAuthToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export function clearAuthToken() {
  return Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    clearCachedProfile(),
  ]).then(() => undefined);
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  return token ? { Authorization: token } : {};
}
