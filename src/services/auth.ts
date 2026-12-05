import { setAuthToken } from './authToken';
import { resetAuthSessionExpired } from './authSessionEvents';
import { clearCachedProfile } from './profileCache';

type AuthResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  errors?: unknown;
  data?: unknown;
};

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

function getApiUrl() {
  if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  return API_URL;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function extractErrorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value)) {
    const messages = value
      .map((entry) => {
        const record = asRecord(entry);
        return typeof entry === 'string'
          ? entry
          : typeof record?.detail === 'string'
            ? record.detail
            : typeof record?.message === 'string'
              ? record.message
              : null;
      })
      .filter((message): message is string => Boolean(message));
    if (messages.length) return messages.join('\n');
  }
  const record = asRecord(value);
  if (record) {
    const fieldMessages = Object.values(record)
      .flatMap((entry) => Array.isArray(entry) ? entry : [entry])
      .filter((entry): entry is string => typeof entry === 'string');
    if (fieldMessages.length) return fieldMessages.join('\n');
  }
  return null;
}

async function requestJson(
  path: string,
  payload: Record<string, unknown>,
  method: 'POST' | 'PATCH' = 'POST',
) {
  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  let body: AuthResponse = {};
  try {
    body = asRecord(await response.json()) as AuthResponse ?? {};
  } catch {
    // Some successful reset requests intentionally return an empty response.
  }

  if (!response.ok || body.success === false) {
    const message = extractErrorMessage(body.errors)
      ?? extractErrorMessage(body.error)
      ?? extractErrorMessage(body.message)
      ?? `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return { body, response };
}

async function postJson(path: string, payload: Record<string, unknown>, method: 'POST' | 'PATCH' = 'POST') {
  const { body } = await requestJson(path, payload, method);
  return body;
}

async function storeSessionToken(response: Response) {
  const token = response.headers.get('authorization');
  if (!token) throw new Error('The server did not return an Authorization token.');
  await clearCachedProfile();
  await setAuthToken(token);
  resetAuthSessionExpired();
}

export async function signInUser(email: string, password: string) {
  const { body, response } = await requestJson('/api/v1/login', {
    user: { email, password },
  });
  await storeSessionToken(response);
  return body;
}

export async function registerUser(input: { email: string; password: string; name: string }) {
  const { body, response } = await requestJson('/api/v1/register', { user: input });
  await storeSessionToken(response);
  return body;
}

export function requestPasswordReset(email: string) {
  return postJson('/api/v1/reset-password', { email });
}

export function resetPassword(input: {
  reset_password_token: string;
  password: string;
  password_confirmation: string;
}) {
  return postJson('/api/v1/reset-password', input, 'PATCH');
}

