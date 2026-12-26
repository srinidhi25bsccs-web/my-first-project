/**
 * Fuel monitoring, maintenance tracking and vehicle alert evaluation.
 *
 * Alert colours: red = critical, orange = warning, green = normal.
 */

import { toDate, daysBetween, addDays } from './dateUtils';
import theme from '../theme/theme';
import { calculateFuelEfficiency, calculateTotalDistance, calculateTotalFuelConsumed } from './tripUtils';

const { colors } = theme;

export const ALERT_LEVELS = Object.freeze({
  CRITICAL: 'critical',
  WARNING: 'warning',
  NORMAL: 'normal',
});

export const ALERT_STYLES = Object.freeze({
  critical: { label: 'Critical', color: colors.danger, background: colors.dangerBackground },
  warning: { label: 'Warning', color: colors.warning, background: colors.warningBackground },
  normal: { label: 'Normal', color: colors.success, background: colors.successBackground },
});

export const FUEL_THRESHOLDS = Object.freeze({
  CRITICAL: 10,
  LOW: 20,
  SERVICE_DUE_SOON_DAYS: 7,
});

const DEFAULT_FUEL_CAPACITY = 100;
const DEFAULT_CONSUMPTION_L_PER_100KM = 12;

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function clampFuelLevel(level) {
  return Math.max(0, Math.min(100, toNumber(level, 0)));
}

export function getMaintenanceInfo(vehicle, now = new Date()) {
  const lastServiceDate = vehicle?.lastServiceDate || null;
  const serviceDueDate = vehicle?.serviceDueDate || null;
  const due = toDate(serviceDueDate);
  const daysUntilDue = due ? daysBetween(now, due) : null;
  const isOverdue = Boolean(due && due.getTime() < toDate(now).getTime());
  const isDueSoon =
    !isOverdue &&
    daysUntilDue !== null &&
    daysUntilDue <= FUEL_THRESHOLDS.SERVICE_DUE_SOON_DAYS;

  let status = 'Good';
  if (vehicle?.requiresAttention || isOverdue) status = 'Overdue';
  else if (isDueSoon) status = 'Service Soon';
  else if (vehicle?.status === 'Under Maintenance') status = 'In Service';

  return {
    lastServiceDate,
    serviceDueDate,
    daysUntilDue,
    isOverdue,
    isDueSoon,
    status,
  };
}

/**
 * Identifies the alert status of a vehicle by combining fuel level,
 * maintenance due dates and immediate-attention flags.
 *
 * Returns { level, color, background, label, reasons }.
 */
export function getVehicleAlertStatus(vehicle, now = new Date()) {
  const fuelLevel = clampFuelLevel(vehicle?.fuelLevel);
  const maintenance = getMaintenanceInfo(vehicle, now);
  const reasons = [];

  if (maintenance.isOverdue) reasons.push('Vehicle servicing is overdue');
  if (vehicle?.requiresAttention) reasons.push('Vehicle requires immediate attention');
  if (fuelLevel <= FUEL_THRESHOLDS.CRITICAL) reasons.push('Fuel level is critically low');

  if (reasons.length > 0) {
    return {
      level: ALERT_LEVELS.CRITICAL,
      ...ALERT_STYLES.critical,
      reasons,
      maintenance,
    };
  }

  if (fuelLevel <= FUEL_THRESHOLDS.LOW) reasons.push('Fuel level is low');
  if (maintenance.isDueSoon) reasons.push('Vehicle servicing is due soon');
  if (vehicle?.status === 'Under Maintenance') reasons.push('Vehicle is under maintenance');

  if (reasons.length > 0) {
    return {
      level: ALERT_LEVELS.WARNING,
      ...ALERT_STYLES.warning,
      reasons,
      maintenance,
    };
  }

  return {
    level: ALERT_LEVELS.NORMAL,
    ...ALERT_STYLES.normal,
    reasons: ['All systems normal'],
    maintenance,
  };
}

/** Fuel metrics for a single vehicle, optionally enriched with trip history. */
export function getFuelMetrics(vehicle, trips = []) {
  const fuelLevel = clampFuelLevel(vehicle?.fuelLevel);
  const fuelCapacity = Math.max(1, toNumber(vehicle?.fuelCapacity, DEFAULT_FUEL_CAPACITY));
  const fuelLitres = Math.round((fuelLevel / 100) * fuelCapacity * 10) / 10;
  const vehicleTrips = trips.filter((trip) => trip.vehicleID === vehicle?.id);
  const fuelConsumed = calculateTotalFuelConsumed(vehicleTrips);
  const distanceTravelled = calculateTotalDistance(vehicleTrips);
  const consumptionPer100Km =
    calculateFuelEfficiency(vehicleTrips) || DEFAULT_CONSUMPTION_L_PER_100KM;
  const projectedDistance = Math.max(0, toNumber(vehicle?.estimatedDistance, 100));
  const estimatedFuelUsage =
    Math.round((consumptionPer100Km * projectedDistance) / 100 * 10) / 10;
  const estimatedRangeKm =
    consumptionPer100Km > 0
      ? Math.round((fuelLitres / consumptionPer100Km) * 100)
      : 0;

  return {
    fuelLevel,
    fuelCapacity,
    fuelLitres,
    fuelConsumed,
    distanceTravelled,
    consumptionPer100Km,
    projectedDistance,
    estimatedFuelUsage,
    estimatedRangeKm,
  };
}

export function filterAlertsByLevel(vehicles = [], level = 'all', now = new Date()) {
  const withAlerts = vehicles.map((vehicle) => ({
    vehicle,
    alert: getVehicleAlertStatus(vehicle, now),
  }));
  if (level === 'all') return withAlerts;
  return withAlerts.filter((entry) => entry.alert.level === level);
}

export function markVehicleServiced(vehicle, now = new Date()) {
  return {
    lastServiceDate: toDate(now).toISOString(),
    serviceDueDate: addDays(now, 90),
    requiresAttention: false,
    status: vehicle?.status === 'Under Maintenance' ? 'Parked' : vehicle?.status,
  };
}
