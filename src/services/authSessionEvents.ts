type AuthSessionExpiredListener = () => void;

const listeners = new Set<AuthSessionExpiredListener>();
let lastExpiredToken: string | null = null;

export function subscribeToAuthSessionExpired(listener: AuthSessionExpiredListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyAuthSessionExpired(token: string) {
  if (lastExpiredToken === token) return;
  lastExpiredToken = token;
  listeners.forEach((listener) => listener());
}

export function resetAuthSessionExpired() {
  lastExpiredToken = null;
}
