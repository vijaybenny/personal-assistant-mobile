import { clearAuthToken, getAuthToken } from './authToken';
import { notifyAuthSessionExpired } from './authSessionEvents';

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const token = await getAuthToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', token);

  const response = await fetch(input, { ...init, headers });
  if (response.status === 401) {
    try {
      await clearAuthToken();
    } catch {
      // Continue to the sign-in screen even if local storage could not be cleared.
    }
    notifyAuthSessionExpired(token ?? 'no-auth-token');
  }
  return response;
}
