import * as SecureStore from 'expo-secure-store';

export type CachedProfile = {
  id: string;
  name: string;
  email: string;
  preferred_location_name: string | null;
  preferred_latitude: number | null;
  preferred_longitude: number | null;
};

type ProfileCacheEntry = {
  profile: CachedProfile;
  expiresAt: number;
};

const CACHE_KEY = 'personal-assistant-profile-cache';
const PROFILE_CACHE_TTL_MS = 15 * 60 * 1000;

export async function getCachedProfile(): Promise<CachedProfile | null> {
  const raw = await SecureStore.getItemAsync(CACHE_KEY);
  if (!raw) return null;

  try {
    const entry = JSON.parse(raw) as ProfileCacheEntry;
    if (
      !entry.profile
      || typeof entry.profile.name !== 'string'
      || typeof entry.profile.email !== 'string'
      || typeof entry.expiresAt !== 'number'
      || entry.expiresAt <= Date.now()
    ) {
      await clearCachedProfile();
      return null;
    }
    entry.profile.preferred_location_name ??= null;
    entry.profile.preferred_latitude ??= null;
    entry.profile.preferred_longitude ??= null;
    return entry.profile;
  } catch {
    await clearCachedProfile();
    return null;
  }
}

export function setCachedProfile(profile: CachedProfile): Promise<void> {
  const entry: ProfileCacheEntry = {
    profile,
    expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
  };
  return SecureStore.setItemAsync(CACHE_KEY, JSON.stringify(entry));
}

export function clearCachedProfile(): Promise<void> {
  return SecureStore.deleteItemAsync(CACHE_KEY);
}
