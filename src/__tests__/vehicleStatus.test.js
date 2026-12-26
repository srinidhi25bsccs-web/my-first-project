import {
  hydrateVehicle,
  isValidCoordinates,
  vehicleReducer,
} from '../context/VehicleContext';
import { STATUS_COLORS } from '../utils/statusColors';
import { sampleVehicles } from '../utils/sampleVehicles';

describe('vehicle status and reducer', () => {
  test('defines distinct status indicators for Moving, Idle, Parked and Maintenance', () => {
    const colors = Object.values(STATUS_COLORS).map((s) => s.text);
    expect(new Set(colors).size).toBe(4);
    expect(STATUS_COLORS.Moving.text).toBe('#22C55E');
    expect(STATUS_COLORS.Idle.text).toBe('#F59E0B');
    expect(STATUS_COLORS.Parked.text).toBe('#3B82F6');
    expect(STATUS_COLORS['Under Maintenance'].text).toBe('#EF4444');
  });

  test('ADD_VEHICLE prepends a vehicle and UPDATE_VEHICLE merges fields', () => {
    const added = vehicleReducer(sampleVehicles, {
      type: 'ADD_VEHICLE',
      vehicle: { id: 'veh-new', vehicleNumber: 'FP-9000', status: 'Parked' },
    });
    expect(added[0].id).toBe('veh-new');
    expect(added).toHaveLength(sampleVehicles.length + 1);

    const updated = vehicleReducer(added, {
      type: 'UPDATE_VEHICLE',
      id: 'veh-new',
      updates: { vehicleName: 'Ford F-150', driverName: 'Jamie Lee' },
    });
    expect(updated.find((v) => v.id === 'veh-new').vehicleName).toBe('Ford F-150');
    expect(updated.find((v) => v.id === 'veh-new').driverName).toBe('Jamie Lee');
  });

  test('UPDATE_STATUS updates status and lastUpdated only for the target vehicle', () => {
    const stamp = '2026-12-24T10:00:00.000Z';
    const next = vehicleReducer(sampleVehicles, {
      type: 'UPDATE_STATUS',
      id: 'veh-003',
      status: 'Moving',
      lastUpdated: stamp,
    });
    expect(next.find((v) => v.id === 'veh-003').status).toBe('Moving');
    expect(next.find((v) => v.id === 'veh-003').lastUpdated).toBe(stamp);
    expect(next.find((v) => v.id === 'veh-001').status).toBe('Moving');
  });

  test('UPDATE_LOCATION writes latitude, longtitude alias and lastUpdated', () => {
    const stamp = '2026-12-24T11:00:00.000Z';
    const next = vehicleReducer(sampleVehicles, {
      type: 'UPDATE_LOCATION',
      id: 'veh-004',
      latitude: 37.81,
      longitude: -122.43,
      lastUpdated: stamp,
    });
    const vehicle = next.find((v) => v.id === 'veh-004');
    expect(vehicle.latitude).toBe(37.81);
    expect(vehicle.longtitude).toBe(-122.43);
    expect(vehicle.longitude).toBe(-122.43);
    expect(vehicle.lastUpdated).toBe(stamp);
  });

  test('UPDATE_LOCATIONS applies batch GPS ticks without touching other vehicles', () => {
    const next = vehicleReducer(sampleVehicles, {
      type: 'UPDATE_LOCATIONS',
      updates: [
        { id: 'veh-001', latitude: 37.79, longitude: -122.40, lastUpdated: '2026-12-24T11:05:00Z' },
        { id: 'veh-002', latitude: 37.80, longitude: -122.41, lastUpdated: '2026-12-24T11:05:00Z' },
      ],
    });
    expect(next.find((v) => v.id === 'veh-001').latitude).toBe(37.79);
    expect(next.find((v) => v.id === 'veh-002').latitude).toBe(37.80);
    expect(next.find((v) => v.id === 'veh-003').latitude).toBe(sampleVehicles[2].latitude);
  });

  test('DELETE_VEHICLE removes only the requested vehicle', () => {
    const next = vehicleReducer(sampleVehicles, {
      type: 'DELETE_VEHICLE',
      id: 'veh-002',
    });
    expect(next).toHaveLength(sampleVehicles.length - 1);
    expect(next.find((v) => v.id === 'veh-002')).toBeUndefined();
  });

  test('validates coordinates and hydrates legacy vehicle records', () => {
    expect(isValidCoordinates(37.77, -122.41)).toBe(true);
    expect(isValidCoordinates(95, -122.41)).toBe(false);
    expect(isValidCoordinates('bad', 0)).toBe(false);

    const legacy = hydrateVehicle({
      id: 'veh-001',
      vehicleNumber: 'FP-1042',
      latitude: 999,
      longtitude: 'oops',
      fuelLevel: 50,
    });
    expect(isValidCoordinates(legacy.latitude, legacy.longitude)).toBe(true);
    expect(legacy.fuelCapacity).toBeGreaterThan(0);
    expect(legacy.serviceDueDate).toBeTruthy();
  });
});
