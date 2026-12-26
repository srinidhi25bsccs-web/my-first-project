import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAuth } from './AuthContext';
import {
  FALLBACK_LOCATION,
  getDeviceLocation,
  requestLocationPermission,
  simulateMovement,
} from '../utils/location';
import { sampleVehicles } from '../utils/sampleVehicles';
import { addDays } from '../utils/dateUtils';
import { normalizeVehicleNumber } from '../utils/validation';
import { animateLayout } from '../utils/animation';

const VehicleContext = createContext(null);

const LOCATION_TICK_MS = 4000;
const PERSIST_DEBOUNCE_MS = 600;

export const getVehiclesStorageKey = (userId) =>
  `@fleetpulse/vehicles/${userId}`;

export function isValidCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Fills maintenance/fuel fields for vehicles saved before those features existed. */
export function hydrateVehicle(vehicle) {
  const fallback = sampleVehicles.find((v) => v.id === vehicle?.id) || {};
  const latitude = Number(vehicle?.latitude);
  const longitude = Number(vehicle?.longitude ?? vehicle?.longtitude);
  const validCoords = isValidCoordinates(latitude, longitude);

  return {
    ...vehicle,
    latitude: validCoords ? latitude : FALLBACK_LOCATION.latitude,
    longtitude: validCoords ? longitude : FALLBACK_LOCATION.longitude,
    longitude: validCoords ? longitude : FALLBACK_LOCATION.longitude,
    fuelCapacity: Number(vehicle?.fuelCapacity) > 0 ? Number(vehicle.fuelCapacity) : fallback.fuelCapacity || 100,
    estimatedDistance: Number(vehicle?.estimatedDistance) > 0 ? Number(vehicle.estimatedDistance) : fallback.estimatedDistance || 100,
    lastServiceDate: vehicle?.lastServiceDate || fallback.lastServiceDate || addDays(new Date(), -30),
    serviceDueDate: vehicle?.serviceDueDate || fallback.serviceDueDate || addDays(new Date(), 60),
    requiresAttention: Boolean(vehicle?.requiresAttention),
  };
}

export function vehicleReducer(state, action) {
  switch (action.type) {
    case 'SET_VEHICLES':
      return action.vehicles;
    case 'ADD_VEHICLE':
      return [action.vehicle, ...state];
    case 'UPDATE_VEHICLE':
      return state.map((vehicle) =>
        vehicle.id === action.id
          ? { ...vehicle, ...action.updates }
          : vehicle,
      );
    case 'UPDATE_LOCATION':
      return state.map((vehicle) =>
        vehicle.id === action.id
          ? {
              ...vehicle,
              latitude: action.latitude,
              longtitude: action.longitude,
              longitude: action.longitude,
              lastUpdated: action.lastUpdated,
            }
          : vehicle,
      );
    case 'UPDATE_LOCATIONS':
      return state.map((vehicle) => {
        const update = action.updates.find((item) => item.id === vehicle.id);
        return update
          ? {
              ...vehicle,
              latitude: update.latitude,
              longtitude: update.longitude,
              longitude: update.longitude,
              lastUpdated: update.lastUpdated,
            }
          : vehicle;
      });
    case 'UPDATE_STATUS':
      return state.map((vehicle) =>
        vehicle.id === action.id
          ? { ...vehicle, status: action.status, lastUpdated: action.lastUpdated }
          : vehicle,
      );
    case 'DELETE_VEHICLE':
      return state.filter((vehicle) => vehicle.id !== action.id);
    default:
      return state;
  }
}

export function VehicleProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [vehicles, dispatch] = useReducer(vehicleReducer, []);
  const [isLoading, setIsLoading] = useState(true);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [locationSource, setLocationSource] = useState('simulated');
  const [liveLocation, setLiveLocation] = useState(FALLBACK_LOCATION);
  const [lastError, setLastError] = useState('');

  const vehiclesRef = useRef([]);
  const hydratedFor = useRef(null);
  const liveLocationRef = useRef(FALLBACK_LOCATION);
  const locationSourceRef = useRef('simulated');
  const simulatedStepRef = useRef(0);
  const persistTimer = useRef(null);
  const persistPending = useRef(null);

  const cancelPersist = useCallback(() => {
    if (persistTimer.current) {
      clearTimeout(persistTimer.current);
      persistTimer.current = null;
    }
    persistPending.current = null;
  }, []);

  const persist = useCallback(
    (nextVehicles, { debounce = false } = {}) => {
      if (!userId || hydratedFor.current !== userId) return;

      const key = getVehiclesStorageKey(userId);
      cancelPersist();

      if (!debounce) {
        AsyncStorage.setItem(key, JSON.stringify(nextVehicles)).catch(() =>
          setLastError('Unable to save vehicle data locally.'),
        );
        return;
      }

      persistPending.current = nextVehicles;
      persistTimer.current = setTimeout(() => {
        const snapshot = persistPending.current;
        persistTimer.current = null;
        persistPending.current = null;
        if (snapshot) {
          AsyncStorage.setItem(key, JSON.stringify(snapshot)).catch(() =>
            setLastError('Unable to save vehicle data locally.'),
          );
        }
      }, PERSIST_DEBOUNCE_MS);
    },
    [userId, cancelPersist],
  );

  // Load the logged-in user's fleet, seeding sample data on first sign-in.
  useEffect(() => {
    let active = true;
    hydratedFor.current = null;
    cancelPersist();
    simulatedStepRef.current = 0;
    setLastError('');

    if (!userId) {
      vehiclesRef.current = [];
      dispatch({ type: 'SET_VEHICLES', vehicles: [] });
      setIsLoading(false);
      return undefined;
    }

    setIsLoading(true);

    (async () => {
      const key = getVehiclesStorageKey(userId);
      let loaded = sampleVehicles.map(hydrateVehicle);

      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) loaded = parsed.map(hydrateVehicle);
        } else {
          await AsyncStorage.setItem(key, JSON.stringify(loaded));
        }
      } catch {
        setLastError('Unable to read saved vehicles. Showing sample fleet.');
      }

      if (active) {
        vehiclesRef.current = loaded;
        hydratedFor.current = userId;
        dispatch({ type: 'SET_VEHICLES', vehicles: loaded });
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [userId, cancelPersist]);

  const commit = useCallback(
    (action, nextVehicles, options) => {
      vehiclesRef.current = nextVehicles;
      dispatch(action);
      persist(nextVehicles, options);
    },
    [persist],
  );

  const updateLocation = useCallback(
    (id, { latitude, longitude }) => {
      if (!isValidCoordinates(latitude, longitude)) return false;
      const lastUpdated = new Date().toISOString();
      const next = vehiclesRef.current.map((vehicle) =>
        vehicle.id === id
          ? {
              ...vehicle,
              latitude,
              longtitude: longitude,
              longitude,
              lastUpdated,
            }
          : vehicle,
      );
      commit(
        { type: 'UPDATE_LOCATION', id, latitude, longitude, lastUpdated },
        next,
      );
      return true;
    },
    [commit],
  );

  const refreshLocation = useCallback(async () => {
    try {
      const permission = await requestLocationPermission();
      setPermissionStatus(permission.status);

      const devicePosition = permission.granted ? await getDeviceLocation() : null;
      const source = devicePosition ? 'gps' : 'simulated';
      const position = devicePosition
        ? devicePosition
        : simulateMovement(liveLocationRef.current, simulatedStepRef.current++);

      locationSourceRef.current = source;
      liveLocationRef.current = position;
      setLocationSource(source);
      setLiveLocation(position);
      setLastError(
        permission.granted
          ? ''
          : 'Location permission denied. Using simulated vehicle coordinates.',
      );

      const primary =
        vehiclesRef.current.find((vehicle) => vehicle.status === 'Moving') ||
        vehiclesRef.current[0];
      if (primary) {
        updateLocation(primary.id, position);
      }

      return { position, source, granted: permission.granted };
    } catch {
      const message = 'Unable to access GPS. Using simulated coordinates.';
      setLastError(message);
      return { position: liveLocationRef.current, source: 'simulated', granted: false, error: message };
    }
  }, [updateLocation]);

  // Request location permission and take the first reading after login.
  useEffect(() => {
    if (!userId || isLoading || !trackingEnabled) return undefined;
    refreshLocation();
    return undefined;
  }, [userId, isLoading, trackingEnabled, refreshLocation]);

  // Periodically refresh GPS (or simulate movement) and update vehicle positions.
  useEffect(() => {
    if (!userId || isLoading || !trackingEnabled) return undefined;

    const interval = setInterval(async () => {
      const currentVehicles = vehiclesRef.current;
      if (currentVehicles.length === 0) return;

      const primary =
        currentVehicles.find((vehicle) => vehicle.status === 'Moving') ||
        currentVehicles[0];
      const lastUpdated = new Date().toISOString();
      const updates = [];

      if (locationSourceRef.current === 'gps') {
        const devicePosition = await getDeviceLocation();
        if (devicePosition) {
          liveLocationRef.current = devicePosition;
          setLiveLocation(devicePosition);
          if (primary) {
            updates.push({ id: primary.id, ...devicePosition, lastUpdated });
          }
        } else {
          locationSourceRef.current = 'simulated';
          setLocationSource('simulated');
          setLastError('GPS signal unavailable. Using simulated coordinates.');
        }
      } else {
        const nextLive = simulateMovement(
          liveLocationRef.current,
          simulatedStepRef.current++,
        );
        liveLocationRef.current = nextLive;
        setLiveLocation(nextLive);
        if (primary) {
          updates.push({ id: primary.id, ...nextLive, lastUpdated });
        }
      }

      // Moving vehicles keep advancing so movement is visible on the map.
      const step = simulatedStepRef.current;
      currentVehicles.forEach((vehicle, index) => {
        if (vehicle.status !== 'Moving' || vehicle.id === primary?.id) return;
        const current = {
          latitude: vehicle.latitude ?? FALLBACK_LOCATION.latitude,
          longitude: vehicle.longitude ?? vehicle.longtitude ?? FALLBACK_LOCATION.longitude,
        };
        updates.push({
          id: vehicle.id,
          ...simulateMovement(current, step + index),
          lastUpdated,
        });
      });

      const validUpdates = updates.filter((item) =>
        isValidCoordinates(item.latitude, item.longitude),
      );
      if (validUpdates.length === 0) return;

      const next = vehiclesRef.current.map((vehicle) => {
        const update = validUpdates.find((item) => item.id === vehicle.id);
        return update
          ? {
              ...vehicle,
              latitude: update.latitude,
              longtitude: update.longitude,
              longitude: update.longitude,
              lastUpdated: update.lastUpdated,
            }
          : vehicle;
      });
      commit({ type: 'UPDATE_LOCATIONS', updates: validUpdates }, next, {
        debounce: true,
      });
    }, LOCATION_TICK_MS);

    return () => clearInterval(interval);
  }, [userId, isLoading, trackingEnabled, commit]);

  useEffect(() => () => cancelPersist(), [cancelPersist]);

  const addVehicle = useCallback(
    (values) => {
      const vehicleNumber = (values.vehicleNumber || '').trim();
      const normalized = normalizeVehicleNumber(vehicleNumber);

      if (
        vehiclesRef.current.some(
          (vehicle) => normalizeVehicleNumber(vehicle.vehicleNumber) === normalized,
        )
      ) {
        return {
          ok: false,
          error: `Vehicle number "${vehicleNumber}" is already registered.`,
        };
      }

      const now = new Date().toISOString();
      const vehicle = hydrateVehicle({
        id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        vehicleNumber,
        vehicleName: (values.vehicleName || '').trim(),
        vehicleType: values.vehicleType,
        registrationNumber: (values.registrationNumber || '').trim(),
        driverName: (values.assignedDriver || '').trim() || 'Unassigned',
        driverId: values.assignedDriver
          ? `drv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          : null,
        status: 'Parked',
        latitude: FALLBACK_LOCATION.latitude,
        longtitude: FALLBACK_LOCATION.longitude,
        longitude: FALLBACK_LOCATION.longitude,
        fuelLevel: 100,
        fuelCapacity: 100,
        estimatedDistance: 150,
        totalDistance: 0,
        lastServiceDate: addDays(now, -1),
        serviceDueDate: addDays(now, 90),
        requiresAttention: false,
        lastUpdated: now,
      });

      animateLayout();
      commit({ type: 'ADD_VEHICLE', vehicle }, [vehicle, ...vehiclesRef.current]);
      return { ok: true, vehicle };
    },
    [commit],
  );

  const updateVehicle = useCallback(
    (id, updates) => {
      const current = vehiclesRef.current.find((vehicle) => vehicle.id === id);
      if (!current) return { ok: false, error: 'Vehicle no longer exists.' };

      if (updates.vehicleNumber !== undefined) {
        const normalized = normalizeVehicleNumber(updates.vehicleNumber);
        if (
          vehiclesRef.current.some(
            (vehicle) =>
              vehicle.id !== id &&
              normalizeVehicleNumber(vehicle.vehicleNumber) === normalized,
          )
        ) {
          return {
            ok: false,
            error: `Vehicle number "${updates.vehicleNumber}" is already registered.`,
          };
        }
      }

      const changed = Object.keys(updates).some(
        (key) => updates[key] !== current[key],
      );
      if (!changed) return { ok: true, vehicle: current, unchanged: true };

      const next = vehiclesRef.current.map((vehicle) =>
        vehicle.id === id ? { ...vehicle, ...updates } : vehicle,
      );
      commit({ type: 'UPDATE_VEHICLE', id, updates }, next);
      return { ok: true, vehicle: next.find((v) => v.id === id) };
    },
    [commit],
  );

  const updateStatus = useCallback(
    (id, status) => {
      const lastUpdated = new Date().toISOString();
      const next = vehiclesRef.current.map((vehicle) =>
        vehicle.id === id ? { ...vehicle, status, lastUpdated } : vehicle,
      );
      commit({ type: 'UPDATE_STATUS', id, status, lastUpdated }, next);
    },
    [commit],
  );

  const deleteVehicle = useCallback(
    (id) => {
      if (!vehiclesRef.current.some((vehicle) => vehicle.id === id)) return false;
      const next = vehiclesRef.current.filter((vehicle) => vehicle.id !== id);
      animateLayout();
      commit({ type: 'DELETE_VEHICLE', id }, next);
      return true;
    },
    [commit],
  );

  const value = useMemo(
    () => ({
      vehicles,
      isLoading,
      addVehicle,
      updateVehicle,
      updateLocation,
      updateStatus,
      deleteVehicle,
      liveLocation,
      locationSource,
      permissionStatus,
      trackingEnabled,
      setTrackingEnabled,
      refreshLocation,
      lastError,
      setLastError,
      storageKey: userId ? getVehiclesStorageKey(userId) : null,
    }),
    [
      vehicles,
      isLoading,
      addVehicle,
      updateVehicle,
      updateLocation,
      updateStatus,
      deleteVehicle,
      liveLocation,
      locationSource,
      permissionStatus,
      trackingEnabled,
      refreshLocation,
      lastError,
      userId,
    ],
  );

  return (
    <VehicleContext.Provider value={value}>{children}</VehicleContext.Provider>
  );
}

export function useVehicles() {
  const context = useContext(VehicleContext);
  if (!context) {
    throw new Error('useVehicles must be used within a VehicleProvider');
  }
  return context;
}
