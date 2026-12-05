import type { CachedProfile } from './profileCache';

type ProfileCacheEntry = {
  profile: CachedProfile;
  expiresAt: number;
};

const CACHE_KEY = 'personal-assistant-profile-cache';
const PROFILE_CACHE_TTL_MS = 15 * 60 * 1000;
let fallbackCache: ProfileCacheEntry | null = null;

export async function getCachedProfile(): Promise<CachedProfile | null> {
  const raw = typeof localStorage !== 'undefined'
    ? localStorage.getItem(CACHE_KEY)
    : fallbackCache ? JSON.stringify(fallbackCache) : null;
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

export async function setCachedProfile(profile: CachedProfile) {
  const entry: ProfileCacheEntry = {
    profile,
    expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
  };
  fallbackCache = entry;
  if (typeof localStorage !== 'undefined') localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
}

export async function clearCachedProfile() {
  fallbackCache = null;
  if (typeof localStorage !== 'undefined') localStorage.removeItem(CACHE_KEY);
}
