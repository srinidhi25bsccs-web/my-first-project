import {
  ALERT_LEVELS,
  ALERT_STYLES,
  FUEL_THRESHOLDS,
  clampFuelLevel,
  filterAlertsByLevel,
  getFuelMetrics,
  getMaintenanceInfo,
  getVehicleAlertStatus,
  markVehicleServiced,
} from '../utils/fuelUtils';
import { sampleVehicles } from '../utils/sampleVehicles';
import { sampleTrips } from '../utils/sampleTrips';
import { addDays } from '../utils/dateUtils';

const now = new Date('2026-12-24T12:00:00Z');

function vehicle(overrides = {}) {
  return {
    id: 'veh-test',
    vehicleNumber: 'FP-1000',
    status: 'Moving',
    fuelLevel: 60,
    fuelCapacity: 100,
    estimatedDistance: 100,
    lastServiceDate: addDays(now, -30),
    serviceDueDate: addDays(now, 60),
    requiresAttention: false,
    ...overrides,
  };
}

describe('fuel monitoring and alert status', () => {
  test('clamps fuel levels and rejects non-numeric input', () => {
    expect(clampFuelLevel(42)).toBe(42);
    expect(clampFuelLevel(-5)).toBe(0);
    expect(clampFuelLevel(150)).toBe(100);
    expect(clampFuelLevel('bad')).toBe(0);
  });

  test('identifies normal conditions in green', () => {
    const alert = getVehicleAlertStatus(vehicle(), now);
    expect(alert.level).toBe(ALERT_LEVELS.NORMAL);
    expect(alert.color).toBe(ALERT_STYLES.normal.color);
    expect(alert.color).toBe('#22C55E');
  });

  test('flags low fuel and due maintenance as orange warnings', () => {
    const lowFuel = getVehicleAlertStatus(vehicle({ fuelLevel: FUEL_THRESHOLDS.LOW }), now);
    expect(lowFuel.level).toBe(ALERT_LEVELS.WARNING);
    expect(lowFuel.color).toBe(ALERT_STYLES.warning.color);
    expect(lowFuel.color).toBe('#F59E0B');
    expect(lowFuel.reasons.join(' ')).toMatch(/low/i);

    const dueSoon = getVehicleAlertStatus(vehicle({ serviceDueDate: addDays(now, 3) }), now);
    expect(dueSoon.level).toBe(ALERT_LEVELS.WARNING);
    expect(dueSoon.reasons.join(' ')).toMatch(/servicing is due/i);
  });

  test('flags critical fuel, overdue service and immediate attention in red', () => {
    const criticalFuel = getVehicleAlertStatus(vehicle({ fuelLevel: 8 }), now);
    expect(criticalFuel.level).toBe(ALERT_LEVELS.CRITICAL);
    expect(criticalFuel.color).toBe(ALERT_STYLES.critical.color);
    expect(criticalFuel.color).toBe('#EF4444');

    const overdue = getVehicleAlertStatus(vehicle({ serviceDueDate: addDays(now, -2) }), now);
    expect(overdue.level).toBe(ALERT_LEVELS.CRITICAL);
    expect(overdue.maintenance.isOverdue).toBe(true);
    expect(overdue.reasons.join(' ')).toMatch(/overdue/i);

    const attention = getVehicleAlertStatus(vehicle({ requiresAttention: true }), now);
    expect(attention.level).toBe(ALERT_LEVELS.CRITICAL);
    expect(attention.reasons.join(' ')).toMatch(/immediate attention/i);
  });

  test('reports maintenance status and dates', () => {
    const info = getMaintenanceInfo(vehicle({ serviceDueDate: addDays(now, 2) }), now);
    expect(info.status).toBe('Service Soon');
    expect(info.isDueSoon).toBe(true);
    expect(info.isOverdue).toBe(false);
    expect(info.daysUntilDue).toBe(2);
    expect(getMaintenanceInfo(vehicle(), now).status).toBe('Good');
  });

  test('calculates fuel consumption, estimated usage and range from trips', () => {
    const trips = sampleTrips.filter((t) => t.vehicleID === 'veh-001');
    const metrics = getFuelMetrics(sampleVehicles[0], trips);
    expect(metrics.fuelLitres).toBeGreaterThan(0);
    expect(metrics.fuelConsumed).toBeGreaterThanOrEqual(0);
    expect(metrics.consumptionPer100Km).toBeGreaterThan(0);
    expect(metrics.estimatedFuelUsage).toBeGreaterThan(0);
    expect(metrics.estimatedRangeKm).toBeGreaterThan(0);
  });

  test('guards against corrupted or negative trip fuel values', () => {
    const metrics = getFuelMetrics(vehicle({ fuelLevel: 'oops', fuelCapacity: -10 }), [
      { vehicleID: 'veh-test', distanceTravelled: -5, fuelConsumed: -99 },
    ]);
    expect(metrics.fuelLevel).toBe(0);
    expect(metrics.fuelCapacity).toBe(1);
    expect(metrics.fuelConsumed).toBe(0);
    expect(metrics.distanceTravelled).toBe(0);
  });

  test('filters alerts by level and marks vehicles serviced', () => {
    const all = filterAlertsByLevel(sampleVehicles, 'all', now);
    expect(all).toHaveLength(sampleVehicles.length);
    expect(filterAlertsByLevel(sampleVehicles, ALERT_LEVELS.CRITICAL, now).length).toBeGreaterThan(0);

    const serviced = markVehicleServiced(sampleVehicles[5], now);
    expect(serviced.lastServiceDate).toBe(now.toISOString());
    expect(serviced.requiresAttention).toBe(false);
    expect(serviced.status).toBe('Parked');
    expect(getVehicleAlertStatus({ ...sampleVehicles[5], ...serviced }, now).level).not.toBe(
      ALERT_LEVELS.CRITICAL,
    );
  });
});
