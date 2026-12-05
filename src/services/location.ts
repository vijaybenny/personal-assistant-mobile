import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type PreferredLocation = {
  name: string;
  latitude: number;
  longitude: number;
};

function getLocationName(place: Location.LocationGeocodedAddress | null | undefined) {
  if (!place) return null;
  return [place.city || place.district || place.subregion, place.region, place.country]
    .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
    .join(', ') || place.name || null;
}

export async function getCurrentDeviceLocation(): Promise<PreferredLocation | null> {
  const permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) return null;

  const current = await Location.getCurrentPositionAsync({});
  let name: string | null = null;
  try {
    const places = await Location.reverseGeocodeAsync(current.coords);
    name = getLocationName(places[0]);
  } catch {
    // Coordinates still provide useful weather context if reverse geocoding fails.
  }

  return {
    name: name ?? 'Current location',
    latitude: current.coords.latitude,
    longitude: current.coords.longitude,
  };
}

export async function searchLocationByName(query: string): Promise<PreferredLocation> {
  const trimmed = query.trim();
  if (!trimmed) throw new Error('Enter a city or place to search.');

  const results = await Location.geocodeAsync(trimmed);
  const result = results[0];
  if (!result) throw new Error('No matching location was found. Try a nearby city or region.');

  let resolvedName: string | null = null;
  try {
    const places = await Location.reverseGeocodeAsync(result);
    resolvedName = getLocationName(places[0]);
  } catch {
    // Retain the searched place name when reverse geocoding is unavailable.
  }

  return {
    name: resolvedName ?? trimmed,
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

export function locationGeocodingNeedsPermission() {
  return Platform.OS === 'android';
}
