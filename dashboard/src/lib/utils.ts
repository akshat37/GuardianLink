import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatTimestamp(iso: string): string {
  try {
    return format(new Date(iso), 'd MMM yyyy, hh:mm aa');
  } catch {
    return iso;
  }
}

export function formatCoords(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

export function getBatteryIcon(level: number | null): string {
  if (level === null) return '🔋';
  if (level < 20) return '🪫';
  return '🔋';
}

export function getGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

const geocodeCache = new Map<string, string>();

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (geocodeCache.has(key)) {
    return geocodeCache.get(key)!;
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const resp = await fetch(url, { headers: { 'User-Agent': 'GuardianLink/1.0' } });
    const data = await resp.json() as { display_name?: string };
    const result = data.display_name ?? `${lat}, ${lng}`;
    geocodeCache.set(key, result);
    return result;
  } catch {
    return `${lat}, ${lng}`;
  }
}
