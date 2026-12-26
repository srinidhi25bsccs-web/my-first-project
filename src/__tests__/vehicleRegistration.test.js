import AsyncStorage from '@react-native-async-storage/async-storage';

import { createHarness, VALID_REGISTER } from './helpers/appHarness';

const NEW_VEHICLE = {
  vehicleNumber: 'FP-9901',
  vehicleName: 'Ford F-150',
  vehicleType: 'Pickup',
  registrationNumber: 'CA-8XYZ123',
  assignedDriver: 'Jordan Lee',
};

describe('vehicle registration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('seeds a per-user fleet and persists new vehicles', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));

    const userId = harness.current.auth.user.id;
    expect(harness.current.vehicles.vehicles).toHaveLength(6);
    expect(harness.current.vehicles.storageKey).toBe(`@fleetpulse/vehicles/${userId}`);

    const added = await harness.run(() => harness.current.vehicles.addVehicle(NEW_VEHICLE));
    expect(added.result.ok).toBe(true);
    expect(added.vehicles.vehicles).toHaveLength(7);
    expect(added.vehicles.vehicles[0].vehicleNumber).toBe('FP-9901');
    expect(added.vehicles.vehicles[0].status).toBe('Parked');
    expect(added.vehicles.vehicles[0].driverName).toBe('Jordan Lee');

    const stored = JSON.parse(AsyncStorage.__store.get(`@fleetpulse/vehicles/${userId}`));
    expect(stored).toHaveLength(7);
    expect(stored[0].vehicleNumber).toBe('FP-9901');
    await harness.unmount();
  });

  test('blocks duplicate vehicle numbers across case, spacing and dashes', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));

    expect(harness.current.vehicles.vehicles).toHaveLength(6);

    const first = await harness.run(() => harness.current.vehicles.addVehicle(NEW_VEHICLE));
    expect(first.result.ok).toBe(true);
    expect(harness.current.vehicles.vehicles).toHaveLength(7);

    for (const duplicate of ['fp9901', 'FP 9901', 'fp-9901', '  FP-9901  ']) {
      const result = await harness.run(() =>
        harness.current.vehicles.addVehicle({ ...NEW_VEHICLE, vehicleNumber: duplicate }),
      );
      expect(result.result.ok).toBe(false);
      expect(result.result.error).toMatch(/already registered/);
    }
    expect(harness.current.vehicles.vehicles).toHaveLength(7);

    const collisionOnEdit = await harness.run(() =>
      harness.current.vehicles.updateVehicle(first.result.vehicle.id, {
        vehicleNumber: 'fp 1042',
      }),
    );
    expect(collisionOnEdit.result.ok).toBe(false);
    expect(collisionOnEdit.result.error).toMatch(/already registered/);

    const noop = await harness.run(() =>
      harness.current.vehicles.updateVehicle(first.result.vehicle.id, { vehicleName: 'Ford F-150' }),
    );
    expect(noop.result.unchanged).toBe(true);
    await harness.unmount();
  });

  test('edits and deletes vehicles with persistence', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    const added = await harness.run(() => harness.current.vehicles.addVehicle(NEW_VEHICLE));
    const id = added.result.vehicle.id;

    const edited = await harness.run(() =>
      harness.current.vehicles.updateVehicle(id, { vehicleName: 'Ford F-150 Crew', status: 'Idle' }),
    );
    expect(edited.result.ok).toBe(true);
    expect(edited.vehicles.vehicles[0].vehicleName).toBe('Ford F-150 Crew');
    expect(edited.vehicles.vehicles[0].status).toBe('Idle');

    const deleted = await harness.run(() => harness.current.vehicles.deleteVehicle(id));
    expect(deleted.result).toBe(true);
    expect(deleted.vehicles.vehicles).toHaveLength(6);
    expect(deleted.vehicles.vehicles.some((v) => v.id === id)).toBe(false);
    expect(
      JSON.parse(AsyncStorage.__store.get(deleted.vehicles.storageKey)).some((v) => v.id === id),
    ).toBe(false);
    await harness.unmount();
  });
});
