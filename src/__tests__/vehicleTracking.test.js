import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

import {
  FALLBACK_LOCATION,
  requestLocationPermission,
  simulateMovement,
} from '../utils/location';
import {
  getVehiclesStorageKey,
  hydrateVehicle,
  isValidCoordinates,
  vehicleReducer,
} from '../context/VehicleContext';

import { createHarness, VALID_REGISTER } from './helpers/appHarness';

describe('vehicle tracking', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    Location.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
    Location.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 37.7749, longitude: -122.4194 },
    });
  });

  test('validates coordinates and falls back for malformed stored vehicles', () => {
    expect(isValidCoordinates(37.7749, -122.4194)).toBe(true);
    expect(isValidCoordinates(91, 0)).toBe(false);
    expect(isValidCoordinates(0, 181)).toBe(false);
    expect(isValidCoordinates('abc', 12)).toBe(false);
    expect(isValidCoordinates('37.5', '-122.1')).toBe(true);

    const hydrated = hydrateVehicle({
      id: 'veh-001',
      latitude: 999,
      longtitude: 'invalid',
      fuelLevel: 40,
    });
    expect(hydrated.latitude).toBe(FALLBACK_LOCATION.latitude);
    expect(hydrated.longitude).toBe(FALLBACK_LOCATION.longitude);
    expect(hydrated.fuelCapacity).toBeGreaterThan(0);
    expect(hydrated.serviceDueDate).toBeTruthy();
  });

  test('reducer applies location and status updates immutably', () => {
    const initial = [
      { id: 'v1', latitude: 1, longtitude: 2, longitude: 2, status: 'Idle' },
      { id: 'v2', latitude: 3, longtitude: 4, longitude: 4, status: 'Moving' },
    ];

    const moved = vehicleReducer(initial, {
      type: 'UPDATE_LOCATION',
      id: 'v1',
      latitude: 10,
      longitude: 20,
      lastUpdated: '2026-12-24T10:00:00Z',
    });
    expect(moved[0].latitude).toBe(10);
    expect(moved[0].longtitude).toBe(20);
    expect(moved[0].lastUpdated).toBe('2026-12-24T10:00:00Z');
    expect(initial[0].latitude).toBe(1);

    const statuses = vehicleReducer(moved, {
      type: 'UPDATE_STATUS',
      id: 'v2',
      status: 'Parked',
      lastUpdated: '2026-12-24T10:01:00Z',
    });
    expect(statuses[1].status).toBe('Parked');
    expect(statuses[1].lastUpdated).toBe('2026-12-24T10:01:00Z');

    const batch = vehicleReducer(statuses, {
      type: 'UPDATE_LOCATIONS',
      updates: [{ id: 'v1', latitude: 11, longitude: 21, lastUpdated: 'now' }],
    });
    expect(batch[0].latitude).toBe(11);
    expect(batch[1].latitude).toBe(3);
  });

  test('updates locations and statuses, rejecting invalid coordinates', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    const target = harness.current.vehicles.vehicles[0];

    const rejected = await harness.run(() =>
      harness.current.vehicles.updateLocation(target.id, { latitude: 999, longitude: -122 }),
    );
    expect(rejected.result).toBe(false);
    expect(rejected.vehicles.vehicles[0].latitude).toBe(target.latitude);

    const updated = await harness.run(() =>
      harness.current.vehicles.updateLocation(target.id, {
        latitude: 37.8,
        longitude: -122.4,
      }),
    );
    expect(updated.result).toBe(true);
    expect(updated.vehicles.vehicles[0].latitude).toBe(37.8);
    expect(updated.vehicles.vehicles[0].lastUpdated).toBeTruthy();

    await harness.run(() => harness.current.vehicles.updateStatus(target.id, 'Under Maintenance'));
    expect(harness.current.vehicles.vehicles[0].status).toBe('Under Maintenance');

    const stored = JSON.parse(
      AsyncStorage.__store.get(
        getVehiclesStorageKey(harness.current.auth.user.id),
      ),
    );
    expect(stored[0].status).toBe('Under Maintenance');
    await harness.unmount();
  });

  test('handles GPS permission, denial fallback and tracking toggle', async () => {
    expect(await requestLocationPermission()).toEqual({ granted: true, status: 'granted' });

    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    expect(harness.current.vehicles.trackingEnabled).toBe(false);

    const gps = await harness.run(() => harness.current.vehicles.refreshLocation());
    expect(gps.result.source).toBe('gps');
    expect(gps.result.granted).toBe(true);
    expect(harness.current.vehicles.locationSource).toBe('gps');
    expect(harness.current.vehicles.permissionStatus).toBe('granted');

    Location.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
    Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
    Location.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });
    const simulated = await harness.run(() => harness.current.vehicles.refreshLocation());
    expect(simulated.result.source).toBe('simulated');
    expect(simulated.result.granted).toBe(false);
    expect(harness.current.vehicles.lastError).toMatch(/permission denied/i);

    const next = simulateMovement(FALLBACK_LOCATION, 2);
    expect(next.latitude).toBeGreaterThanOrEqual(37.7);
    expect(next.latitude).toBeLessThanOrEqual(37.85);

    await harness.run(() => harness.current.vehicles.setTrackingEnabled(true));
    expect(harness.current.vehicles.trackingEnabled).toBe(true);
    await harness.run(() => harness.current.vehicles.setTrackingEnabled(false));
    await harness.unmount();
  });
});
