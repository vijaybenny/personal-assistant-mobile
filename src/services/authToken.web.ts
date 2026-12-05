import { clearCachedProfile } from './profileCache';

const TOKEN_KEY = 'personal-assistant-auth-token';
let fallbackToken: string | null = null;

export async function getAuthToken() {
  if (typeof localStorage !== 'undefined') return localStorage.getItem(TOKEN_KEY);
  return fallbackToken;
}

export async function setAuthToken(token: string) {
  fallbackToken = token;
  if (typeof localStorage !== 'undefined') localStorage.setItem(TOKEN_KEY, token);
}

export async function clearAuthToken() {
  fallbackToken = null;
  if (typeof localStorage !== 'undefined') localStorage.removeItem(TOKEN_KEY);
  await clearCachedProfile();
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  return token ? { Authorization: token } : {};
}
