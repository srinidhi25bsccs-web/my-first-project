import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { ToastProvider, useToast } from '../../components/ToastProvider';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { TripProvider, useTrips } from '../../context/TripContext';
import { VehicleProvider, useVehicles } from '../../context/VehicleContext';

export function createHarness({ withToast = false, tracking = false } = {}) {
  let snapshot = {};
  let renderer;

  function Probe() {
    snapshot.auth = useAuth();
    snapshot.vehicles = useVehicles();
    snapshot.trips = useTrips();
    if (withToast) snapshot.toast = useToast();
    return null;
  }

  const tree = (
    <AuthProvider>
      <ToastProvider>
        <VehicleProvider>
          <TripProvider>
            <Probe />
          </TripProvider>
        </VehicleProvider>
      </ToastProvider>
    </AuthProvider>
  );

  return {
    async mount() {
      await act(async () => {
        renderer = TestRenderer.create(tree);
      });
      if (!tracking) {
        await act(async () => {
          snapshot.vehicles.setTrackingEnabled(false);
        });
      }
      return this;
    },
    get current() {
      return snapshot;
    },
    async run(callback) {
      let result;
      await act(async () => {
        result = await callback();
      });
      return { ...snapshot, result };
    },
    async unmount() {
      await act(async () => {
        renderer?.unmount();
      });
    },
  };
}

export const VALID_REGISTER = {
  name: 'Alex Morgan',
  businessName: 'Metro Transit',
  email: 'alex@metro.example',
  phone: '+1 555 010 2000',
  password: 'Password123!',
};
