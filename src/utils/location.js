import { Platform } from 'react-native';
import * as Location from 'expo-location';

/** Simulated GPS position in the San Francisco Bay Area. */
export const FALLBACK_LOCATION = Object.freeze({
  latitude: 37.7749,
  longitude: -122.4194,
});

/**
 * Requests foreground location permission. iOS exposes a dedicated foreground
 * permission flow, while Android uses requestPermissionsAsync for foreground
 * (fine/coarse) access. Background location is intentionally not requested.
 */
export async function requestLocationPermission() {
  try {
    const existing = await Location.getPermissionsAsync();
    if (existing.status === 'granted') {
      return { granted: true, status: existing.status };
    }

    const result =
      Platform.OS === 'ios'
        ? await Location.requestForegroundPermissionsAsync()
        : await Location.requestPermissionsAsync();

    return { granted: result.status === 'granted', status: result.status };
  } catch {
    return { granted: false, status: 'error' };
  }
}

/** Returns device GPS coordinates, or null when unavailable/denied. */
export async function getDeviceLocation() {
  const permission = await requestLocationPermission();
  if (!permission.granted) return null;

  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch {
    return null;
  }
}

/** Produces a small, bounded coordinate step for simulated vehicle movement. */
export function simulateMovement(current, stepIndex = 0) {
  const angle = (stepIndex * 0.7) % (Math.PI * 2);
  const delta = 0.0015;
  const latitude = Math.min(
    37.85,
    Math.max(37.7, (current?.latitude ?? FALLBACK_LOCATION.latitude) + Math.cos(angle) * delta),
  );
  const longitude = Math.min(
    -122.35,
    Math.max(-122.48, (current?.longitude ?? FALLBACK_LOCATION.longitude) + Math.sin(angle) * delta),
  );

  return { latitude, longitude };
}
