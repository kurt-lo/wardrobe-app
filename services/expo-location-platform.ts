import * as Location from 'expo-location';

import type { LocationPlatform } from './weather-service';

/** A position this recent is as good as a new one for weather, and costs no GPS fix. */
const LAST_KNOWN_MAX_AGE_MS = 30 * 60 * 1000;

export function createExpoLocationPlatform(): LocationPlatform {
  return {
    async requestPermission() {
      const response = await Location.requestForegroundPermissionsAsync();
      return response.granted;
    },
    async getCurrentPosition() {
      try {
        const position =
          (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS })) ??
          // City-level accuracy is all weather needs, and it is quicker and works indoors.
          (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
        return { latitude: position.coords.latitude, longitude: position.coords.longitude };
      } catch {
        return null;
      }
    },
  };
}
