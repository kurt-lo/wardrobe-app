import * as Location from 'expo-location';

import { createExpoLocationPlatform } from '@/services/expo-location-platform';

// The native module is replaced by fakes: no GPS and no permission dialog.
jest.mock('expo-location', () => ({
  Accuracy: { Low: 2 },
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}));

const location = jest.mocked(Location);
const position = (latitude: number, longitude: number) =>
  ({ coords: { latitude, longitude, altitude: 30, accuracy: 500 }, timestamp: 1 }) as never;

describe('expo location platform', () => {
  beforeEach(() => jest.resetAllMocks());

  it('reports whether location access was granted', async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: false } as never);
    expect(await createExpoLocationPlatform().requestPermission()).toBe(false);
    location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true } as never);
    expect(await createExpoLocationPlatform().requestPermission()).toBe(true);
  });

  it('uses a recent last-known position without waking the GPS', async () => {
    location.getLastKnownPositionAsync.mockResolvedValue(position(52.5, 13.4));

    expect(await createExpoLocationPlatform().getCurrentPosition()).toEqual({
      latitude: 52.5,
      longitude: 13.4,
    });
    expect(location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('asks for a low-accuracy fix when there is no recent position, returning coordinates only', async () => {
    location.getLastKnownPositionAsync.mockResolvedValue(null);
    location.getCurrentPositionAsync.mockResolvedValue(position(48.8, 2.3));

    expect(await createExpoLocationPlatform().getCurrentPosition()).toEqual({
      latitude: 48.8,
      longitude: 2.3,
    });
    expect(location.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 2 });
  });

  it('returns null when no position can be found', async () => {
    location.getLastKnownPositionAsync.mockResolvedValue(null);
    location.getCurrentPositionAsync.mockRejectedValue(new Error('Location is unavailable'));

    expect(await createExpoLocationPlatform().getCurrentPosition()).toBeNull();
  });
});
