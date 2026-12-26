import { ALERT_LEVELS, getVehicleAlertStatus } from '../utils/fuelUtils';
import { sampleVehicles } from '../utils/sampleVehicles';

describe('maintenance alerts across sample fleet', () => {
  const now = new Date('2026-12-24T12:00:00Z');

  test('sample fleet contains critical, warning and normal vehicles', () => {
    const levels = sampleVehicles.map((v) => getVehicleAlertStatus(v, now).level);
    expect(levels).toContain(ALERT_LEVELS.CRITICAL);
    expect(levels).toContain(ALERT_LEVELS.WARNING);
    expect(levels).toContain(ALERT_LEVELS.NORMAL);
  });

  test('overdue maintenance and immediate attention are critical with red', () => {
    const maintenanceTruck = sampleVehicles.find((v) => v.id === 'veh-006');
    const alert = getVehicleAlertStatus(maintenanceTruck, now);
    expect(alert.level).toBe(ALERT_LEVELS.CRITICAL);
    expect(alert.color).toBe('#EF4444');
    expect(alert.reasons).toEqual(
      expect.arrayContaining([
        'Vehicle servicing is overdue',
        'Vehicle requires immediate attention',
      ]),
    );
  });

  test('critically low fuel is red and low fuel is orange', () => {
    const critical = getVehicleAlertStatus(sampleVehicles.find((v) => v.id === 'veh-005'), now);
    expect(critical.level).toBe(ALERT_LEVELS.CRITICAL);
    expect(critical.color).toBe('#EF4444');

    const warning = getVehicleAlertStatus(sampleVehicles.find((v) => v.id === 'veh-002'), now);
    expect(warning.level).toBe(ALERT_LEVELS.WARNING);
    expect(warning.color).toBe('#F59E0B');
  });

  test('healthy vehicle is green with no action required', () => {
    const normal = getVehicleAlertStatus(sampleVehicles.find((v) => v.id === 'veh-001'), now);
    expect(normal.level).toBe(ALERT_LEVELS.NORMAL);
    expect(normal.color).toBe('#22C55E');
    expect(normal.reasons).toEqual(['All systems normal']);
  });
});
