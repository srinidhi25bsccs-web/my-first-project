/**
 * Trip calculations and formatting helpers.
 *
 * A trip has the shape:
 * {
 *   tripID, vehicleID, driverName, startLocation, endLocation,
 *   startTime, endTime, distanceTravelled, fuelConsumed, tripStatus
 * }
 */

import {
  calculateDurationMinutes,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  isWithinPeriod,
} from './dateUtils';

export {
  calculateDurationMinutes,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  isWithinPeriod,
};

export const TRIP_STATUSES = ['Completed', 'In Progress', 'Cancelled'];

function toNonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

/** Duration of a trip in minutes (timezone/DST safe). */
export function calculateTripDuration(trip) {
  if (!trip) return 0;
  return calculateDurationMinutes(trip.startTime, trip.endTime);
}

export function formatTripDuration(trip) {
  return formatDuration(calculateTripDuration(trip));
}

/** Formats start and end dates for trip lists. */
export function formatTripDates(trip) {
  return {
    start: formatDateTime(trip?.startTime),
    end: trip?.endTime ? formatDateTime(trip.endTime) : 'In progress',
    startDate: formatDate(trip?.startTime),
    startTime: formatTime(trip?.startTime),
    endDate: trip?.endTime ? formatDate(trip.endTime) : 'In progress',
    endTime: trip?.endTime ? formatTime(trip.endTime) : '—',
  };
}

export function calculateTotalDistance(trips = []) {
  return (
    Math.round(
      trips.reduce(
        (total, trip) => total + toNonNegativeNumber(trip?.distanceTravelled),
        0,
      ) * 10,
    ) / 10
  );
}

export function calculateTotalFuelConsumed(trips = []) {
  return (
    Math.round(
      trips.reduce(
        (total, trip) => total + toNonNegativeNumber(trip?.fuelConsumed),
        0,
      ) * 10,
    ) / 10
  );
}

export function calculateTotalDrivingTime(trips = []) {
  return trips.reduce(
    (total, trip) =>
      total +
      (trip?.tripStatus === 'Cancelled' ? 0 : calculateTripDuration(trip)),
    0,
  );
}

/** Litres per 100 km, guarded against zero/negative distances and fuel. */
export function calculateFuelEfficiency(trips = []) {
  const distance = calculateTotalDistance(trips);
  const fuel = calculateTotalFuelConsumed(trips);
  if (distance <= 0 || fuel <= 0) return 0;
  return Math.round((fuel / distance) * 10000) / 100;
}

/** Estimates fuel needed for a given distance using observed L/100km. */
export function estimateFuelForDistance(trips = [], distanceKm = 100, fallback = 12) {
  const efficiency = calculateFuelEfficiency(trips) || fallback;
  return Math.round((efficiency * Math.max(0, distanceKm)) / 100 * 10) / 10;
}

export function filterTripsByStatus(trips = [], status = 'All') {
  if (status === 'All') return trips;
  return trips.filter((trip) => trip.tripStatus === status);
}

export function filterTripsByPeriod(trips = [], period = 'All', now = new Date()) {
  if (period === 'All') return trips;
  return trips.filter((trip) => isWithinPeriod(trip.startTime, period, now));
}

export function createTrip(values, existingTrips = []) {
  const now = new Date().toISOString();
  const tripID = `trip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const startTime = values.startTime || now;
  const endTime = values.endTime || null;
  const distanceTravelled = toNonNegativeNumber(values.distanceTravelled);
  const fuelConsumed =
    values.fuelConsumed !== undefined && values.fuelConsumed !== null && values.fuelConsumed !== ''
      ? toNonNegativeNumber(values.fuelConsumed)
      : Math.round(estimateFuelForDistance(existingTrips, distanceTravelled) * 10) / 10;

  return {
    tripID,
    vehicleID: values.vehicleID || null,
    driverName: (values.driverName || '').trim() || 'Unassigned',
    startLocation: (values.startLocation || '').trim() || 'Unknown',
    endLocation: (values.endLocation || '').trim() || 'Unknown',
    startTime,
    endTime,
    distanceTravelled,
    fuelConsumed,
    tripStatus:
      (values.tripStatus && TRIP_STATUSES.includes(values.tripStatus)
        ? values.tripStatus
        : endTime
          ? 'Completed'
          : 'In Progress'),
  };
}

/** Aggregates performance metrics for a single driver. */
export function summarizeDriverPerformance(trips = []) {
  const completed = trips.filter((trip) => trip.tripStatus === 'Completed');
  const drivingTime = calculateTotalDrivingTime(trips);
  const idleTime = Math.round(
    trips.reduce((total, trip) => total + toNonNegativeNumber(trip?.idleTime), 0),
  );

  return {
    totalTrips: trips.length,
    completedTrips: completed.length,
    totalDistance: calculateTotalDistance(trips),
    fuelConsumed: calculateTotalFuelConsumed(trips),
    totalDrivingTime: drivingTime,
    idleTime,
    completionRate:
      trips.length > 0 ? Math.round((completed.length / trips.length) * 100) : 0,
  };
}
