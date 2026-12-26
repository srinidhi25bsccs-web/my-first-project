import {
  calculateFuelEfficiency,
  calculateTotalDistance,
  calculateTotalDrivingTime,
  calculateTotalFuelConsumed,
  calculateTripDuration,
  createTrip,
  estimateFuelForDistance,
  filterTripsByPeriod,
  filterTripsByStatus,
  formatTripDates,
  formatTripDuration,
  summarizeDriverPerformance,
} from '../utils/tripUtils';
import { sampleTrips } from '../utils/sampleTrips';

const baseTrip = {
  tripID: 'trip-1',
  vehicleID: 'veh-001',
  driverName: 'Alex Morgan',
  startLocation: 'San Francisco Depot',
  endLocation: 'Oakland Port',
  startTime: '2026-12-24T08:00:00.000Z',
  endTime: '2026-12-24T09:30:00.000Z',
  distanceTravelled: 90,
  fuelConsumed: 13.5,
  tripStatus: 'Completed',
  idleTime: 10,
};

describe('trip calculations and formatting', () => {
  test('calculates trip duration in minutes and formats it', () => {
    expect(calculateTripDuration(baseTrip)).toBe(90);
    expect(formatTripDuration(baseTrip)).toBe('1h 30m');
    expect(calculateTripDuration({ ...baseTrip, endTime: null })).toBe(0);
    expect(calculateTripDuration({ ...baseTrip, endTime: 'bad' })).toBe(0);
    expect(calculateTripDuration(null)).toBe(0);
  });

  test('formats trip dates for display', () => {
    const dates = formatTripDates(baseTrip);
    expect(dates.start).toContain('2026');
    expect(dates.end).toContain('2026');
    expect(formatTripDates({ ...baseTrip, endTime: null }).end).toBe('In progress');
  });

  test('sums total distance, fuel and driving time while ignoring invalid values', () => {
    const trips = [
      baseTrip,
      { ...baseTrip, tripID: 'trip-2', distanceTravelled: 40.5, fuelConsumed: 6, endTime: '2026-12-24T10:00:00.000Z' },
      { ...baseTrip, tripID: 'trip-3', distanceTravelled: -20, fuelConsumed: NaN, tripStatus: 'Cancelled' },
    ];
    expect(calculateTotalDistance(trips)).toBe(130.5);
    expect(calculateTotalFuelConsumed(trips)).toBe(19.5);
    expect(calculateTotalDrivingTime(trips)).toBe(210);
    expect(calculateTotalDistance([])).toBe(0);
    expect(calculateTotalFuelConsumed([])).toBe(0);
  });

  test('calculates fuel efficiency and estimated fuel usage safely', () => {
    expect(calculateFuelEfficiency([baseTrip])).toBe(15);
    expect(calculateFuelEfficiency([{ ...baseTrip, distanceTravelled: 0 }])).toBe(0);
    expect(calculateFuelEfficiency([{ ...baseTrip, fuelConsumed: 0 }])).toBe(0);
    expect(estimateFuelForDistance([baseTrip], 100)).toBe(15);
    expect(estimateFuelForDistance([], 100, 12)).toBe(12);
  });

  test('creates trips with unique IDs, defaults and guarded fuel values', () => {
    const created = createTrip({
      vehicleID: 'veh-002',
      driverName: 'Priya Nair',
      startLocation: 'Oakland Port',
      endLocation: 'San Jose',
      startTime: '2026-12-24T12:00:00.000Z',
      endTime: '2026-12-24T13:00:00.000Z',
      distanceTravelled: 60,
    }, [baseTrip]);

    expect(created.tripID).toMatch(/^trip-/);
    expect(created.tripStatus).toBe('Completed');
    expect(created.fuelConsumed).toBeGreaterThan(0);
    expect(createTrip({ ...baseTrip, tripID: undefined }).tripID).not.toBe(created.tripID);
    expect(createTrip({ distanceTravelled: -5 }).distanceTravelled).toBe(0);
  });

  test('filters trips by status and reporting period', () => {
    expect(filterTripsByStatus(sampleTrips, 'Completed').every((t) => t.tripStatus === 'Completed')).toBe(true);
    expect(filterTripsByStatus(sampleTrips, 'All')).toHaveLength(sampleTrips.length);
    expect(filterTripsByPeriod(sampleTrips, 'Daily').length).toBeGreaterThan(0);
    expect(filterTripsByPeriod(sampleTrips, 'Weekly').length).toBeGreaterThanOrEqual(
      filterTripsByPeriod(sampleTrips, 'Daily').length,
    );
    expect(filterTripsByPeriod(sampleTrips, 'Monthly').length).toBeGreaterThanOrEqual(
      filterTripsByPeriod(sampleTrips, 'Weekly').length,
    );
  });

  test('summarizes driver performance including idle and completion', () => {
    const summary = summarizeDriverPerformance([
      baseTrip,
      { ...baseTrip, tripID: 'trip-2', tripStatus: 'In Progress', endTime: null, idleTime: 5 },
      { ...baseTrip, tripID: 'trip-3', tripStatus: 'Cancelled', endTime: null, distanceTravelled: 10, fuelConsumed: 1 },
    ]);
    expect(summary.totalTrips).toBe(3);
    expect(summary.completedTrips).toBe(1);
    expect(summary.completionRate).toBe(33);
    expect(summary.totalDistance).toBe(190);
    expect(summary.fuelConsumed).toBe(28);
    expect(summary.totalDrivingTime).toBe(90);
    expect(summary.idleTime).toBe(25);
  });
});
