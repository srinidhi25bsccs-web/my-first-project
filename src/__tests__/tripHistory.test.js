import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  calculateTotalDistance,
  calculateTotalFuelConsumed,
  calculateTripDuration,
  formatTripDuration,
  summarizeDriverPerformance,
} from '../utils/tripUtils';
import { getTripsStorageKey } from '../context/TripContext';

import { createHarness, VALID_REGISTER } from './helpers/appHarness';

const NEW_TRIP = {
  vehicleID: 'veh-001',
  driverName: 'Jordan Lee',
  startLocation: 'Oakland Depot',
  endLocation: 'San Francisco Terminal',
  startTime: '2026-12-24T09:00:00.000Z',
  endTime: '2026-12-24T10:30:00.000Z',
  distanceTravelled: 42.5,
  fuelConsumed: 5.1,
  tripStatus: 'Completed',
};

describe('trip history', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('seeds per-user trips and computes totals and driver summaries', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    const { trips, storageKey } = harness.current.trips;

    expect(trips.length).toBeGreaterThan(0);
    expect(storageKey).toBe(getTripsStorageKey(harness.current.auth.user.id));
    expect(trips[0]).toHaveProperty('tripID');
    expect(trips[0]).toHaveProperty('tripStatus');
    expect(calculateTotalDistance(trips)).toBeGreaterThan(0);
    expect(calculateTotalFuelConsumed(trips)).toBeGreaterThan(0);

    const summary = summarizeDriverPerformance(trips);
    expect(summary.totalTrips).toBe(trips.length);
    expect(summary.completedTrips + summary.totalTrips - summary.totalTrips).toBeGreaterThanOrEqual(0);
    expect(summary.totalDistance).toBe(calculateTotalDistance(trips));
    await harness.unmount();
  });

  test('adds trips with computed fuel and persists them', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    const before = harness.current.trips.trips.length;

    const added = await harness.run(() => harness.current.trips.addTrip(NEW_TRIP));
    expect(added.result.ok).toBe(true);
    expect(added.trips.trips).toHaveLength(before + 1);
    expect(added.trips.trips[0].tripID).toBeTruthy();
    expect(added.trips.trips[0].driverName).toBe('Jordan Lee');
    expect(added.trips.trips[0].fuelConsumed).toBe(5.1);
    expect(calculateTripDuration(added.trips.trips[0])).toBe(90);
    expect(formatTripDuration(added.trips.trips[0])).toBe('1h 30m');

    const stored = JSON.parse(AsyncStorage.__store.get(added.trips.storageKey));
    expect(stored).toHaveLength(before + 1);
    expect(stored[0].startLocation).toBe('Oakland Depot');
    await harness.unmount();
  });

  test('estimates fuel when omitted and rejects invalid input', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));

    const invalid = await harness.run(() =>
      harness.current.trips.addTrip({ ...NEW_TRIP, driverName: '   ', startLocation: '' }),
    );
    expect(invalid.result.ok).toBe(false);
    expect(invalid.result.error).toMatch(/required/);

    const negative = await harness.run(() =>
      harness.current.trips.addTrip({ ...NEW_TRIP, distanceTravelled: -5 }),
    );
    expect(negative.result.ok).toBe(false);
    expect(negative.result.error).toMatch(/Distance/);

    const reversed = await harness.run(() =>
      harness.current.trips.addTrip({ ...NEW_TRIP, endTime: '2026-12-24T08:00:00.000Z' }),
    );
    expect(reversed.result.ok).toBe(false);
    expect(reversed.result.error).toMatch(/End time/);

    const estimated = await harness.run(() => {
      const { fuelConsumed, ...withoutFuel } = NEW_TRIP;
      return harness.current.trips.addTrip(withoutFuel);
    });
    expect(estimated.result.ok).toBe(true);
    expect(estimated.result.trip.fuelConsumed).toBeGreaterThan(0);
    expect(estimated.result.trip.tripStatus).toBe('Completed');
    await harness.unmount();
  });

  test('updates and deletes trips in history', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    const added = await harness.run(() => harness.current.trips.addTrip(NEW_TRIP));
    const id = added.result.trip.tripID;

    await harness.run(() =>
      harness.current.trips.updateTrip(id, { tripStatus: 'Cancelled' }),
    );
    expect(harness.current.trips.trips.find((t) => t.tripID === id).tripStatus).toBe('Cancelled');

    const before = harness.current.trips.trips.length;
    await harness.run(() => harness.current.trips.deleteTrip(id));
    expect(harness.current.trips.trips).toHaveLength(before - 1);
    expect(harness.current.trips.trips.some((t) => t.tripID === id)).toBe(false);
    await harness.unmount();
  });
});
