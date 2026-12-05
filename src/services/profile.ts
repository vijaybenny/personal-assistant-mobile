import { authenticatedFetch } from './authenticatedFetch';
import type { PreferredLocation } from './location';
import { getCachedProfile, setCachedProfile } from './profileCache';

export type ProfileUser = {
  id: string;
  name: string;
  email: string;
  preferred_location_name: string | null;
  preferred_latitude: number | null;
  preferred_longitude: number | null;
};

type ApiResponse = {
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

function coordinate(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function errorMessage(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value)) {
    const messages = value.map((entry) => {
      if (typeof entry === 'string') return entry;
      const record = asRecord(entry);
      return typeof record?.detail === 'string'
        ? record.detail
        : typeof record?.message === 'string'
          ? record.message
          : null;
    }).filter((message): message is string => Boolean(message));
    if (messages.length) return messages.join('\n');
  }
  return null;
}

async function readResponse(response: Response): Promise<ApiResponse> {
  let body: ApiResponse = {};
  try {
    body = asRecord(await response.json()) as ApiResponse ?? {};
  } catch {
    // A successful logout may return an empty body.
  }

  if (!response.ok || body.success === false) {
    throw new Error(
      errorMessage(body.errors)
        ?? errorMessage(body.error)
        ?? body.message
        ?? `Profile request failed with status ${response.status}`,
    );
  }
  return body;
}

function serializeProfileUser(data: unknown, fallback?: ProfileUser | null): ProfileUser {
  const dataRecord = asRecord(data);
  const profileResource = asRecord(dataRecord?.user) ?? dataRecord;
  const user = asRecord(profileResource?.attributes) ?? profileResource;
  if (
    !user
    || (typeof user.id !== 'string' && typeof user.id !== 'number')
    || typeof user.name !== 'string'
    || typeof user.email !== 'string'
  ) {
    throw new Error('The server response is missing profile details.');
  }

  const hasPreferredLocation = Object.prototype.hasOwnProperty.call(user, 'preferred_location');
  const preferredLocation = asRecord(user.preferred_location);
  const hasLegacyLocationFields = [
    'preferred_location_name',
    'preferred_latitude',
    'preferred_longitude',
  ].some((key) => Object.prototype.hasOwnProperty.call(user, key));
  const preferredLocationName = hasPreferredLocation
    ? typeof preferredLocation?.name === 'string' ? preferredLocation.name : null
    : typeof user.preferred_location_name === 'string'
      ? user.preferred_location_name
      : null;
  const preferredLatitude = hasPreferredLocation
    ? coordinate(preferredLocation?.latitude)
    : coordinate(user.preferred_latitude);
  const preferredLongitude = hasPreferredLocation
    ? coordinate(preferredLocation?.longitude)
    : coordinate(user.preferred_longitude);

  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    preferred_location_name: hasPreferredLocation || hasLegacyLocationFields
      ? preferredLocationName
      : fallback?.preferred_location_name ?? null,
    preferred_latitude: hasPreferredLocation || hasLegacyLocationFields
      ? preferredLatitude
      : fallback?.preferred_latitude ?? null,
    preferred_longitude: hasPreferredLocation || hasLegacyLocationFields
      ? preferredLongitude
      : fallback?.preferred_longitude ?? null,
  };
}

export async function getProfile(): Promise<ProfileUser> {
  const cachedProfile = await getCachedProfile();
  if (cachedProfile) return cachedProfile;

  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/profile`, {
    headers: { Accept: 'application/json' },
  });
  const body = await readResponse(response);
  const profile = serializeProfileUser(body.data);
  await setCachedProfile(profile);
  return profile;
}

export async function updateProfileName(name: string): Promise<ProfileUser> {
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/profile`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name }),
  });
  const body = await readResponse(response);
  const profile = serializeProfileUser(body.data, await getCachedProfile());
  await setCachedProfile(profile);
  return profile;
}

export async function updatePreferredLocation(
  location: PreferredLocation | null,
): Promise<ProfileUser> {
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/profile`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      preferred_location_name: location?.name ?? null,
      preferred_latitude: location?.latitude ?? null,
      preferred_longitude: location?.longitude ?? null,
    }),
  });
  const body = await readResponse(response);
  const profile = serializeProfileUser(body.data);
  await setCachedProfile(profile);
  return profile;
}

export async function logoutUser(): Promise<void> {
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/logout`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  await readResponse(response);
}
