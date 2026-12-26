/**
 * Seed trip history for offline demonstration.
 * Timestamps are relative to the current date so Daily/Weekly/Monthly filters
 * always include data.
 */

import { addDays } from './dateUtils';
import { sampleVehicles } from './sampleVehicles';

const ROUTES = [
  ['San Francisco Depot', 'Oakland Port'],
  ['Oakland Port', 'San Jose Distribution'],
  ['San Jose Distribution', 'Palo Alto Hub'],
  ['Mission District', 'SFO Cargo Terminal'],
  ['SFO Cargo Terminal', 'San Francisco Depot'],
  ['Berkeley Yard', 'Richmond Depot'],
  ['Daly City Hub', 'San Mateo Center'],
  ['Financial District', 'Embarcadero Center'],
];

function tripDate(daysAgo, hour, minute = 0) {
  const date = new Date(addDays(new Date(), -daysAgo));
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function buildTrips() {
  const trips = [];
  const patterns = [
    [0, 7, 45, 92, 14.2],
    [0, 13, 30, 64, 10.1],
    [1, 8, 0, 118, 18.6],
    [1, 14, 15, 76, 12.4],
    [2, 9, 30, 54, 8.9],
    [3, 7, 15, 135, 21.3],
    [4, 10, 0, 88, 13.7],
    [5, 8, 45, 102, 16.1],
    [6, 11, 30, 68, 10.8],
    [8, 7, 0, 146, 22.9],
    [10, 9, 15, 74, 11.5],
    [12, 13, 0, 96, 15.2],
    [14, 8, 30, 112, 17.4],
    [16, 10, 15, 62, 9.8],
    [18, 7, 45, 128, 19.7],
    [20, 11, 0, 84, 13.1],
    [22, 9, 0, 138, 21.8],
    [24, 14, 30, 70, 11.0],
    [26, 8, 15, 105, 16.4],
    [28, 10, 30, 91, 14.0],
  ];

  patterns.forEach(([daysAgo, hour, minute, distance, fuel], index) => {
    const vehicle = sampleVehicles[index % sampleVehicles.length];
    const route = ROUTES[index % ROUTES.length];
    const start = tripDate(daysAgo, hour, minute);
    const durationMinutes = Math.round(28 + distance * 0.62);
    const end = new Date(
      new Date(start).getTime() + durationMinutes * 60000,
    ).toISOString();

    trips.push({
      tripID: `trip-seed-${String(index + 1).padStart(3, '0')}`,
      vehicleID: vehicle.id,
      driverName: vehicle.driverName,
      startLocation: route[0],
      endLocation: route[1],
      startTime: start,
      endTime: end,
      distanceTravelled: distance,
      fuelConsumed: fuel,
      idleTime: Math.round(durationMinutes * 0.12),
      tripStatus: 'Completed',
    });
  });

  const activeVehicle = sampleVehicles[0];
  trips.unshift({
    tripID: 'trip-seed-live',
    vehicleID: activeVehicle.id,
    driverName: activeVehicle.driverName,
    startLocation: 'San Francisco Depot',
    endLocation: 'Oakland Port',
    startTime: new Date(Date.now() - 22 * 60000).toISOString(),
    endTime: null,
    distanceTravelled: 24.5,
    fuelConsumed: 3.8,
    idleTime: 3,
    tripStatus: 'In Progress',
  });

  return trips;
}

export const sampleTrips = buildTrips();

export default sampleTrips;
