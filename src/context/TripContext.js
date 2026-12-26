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
import { createTrip } from '../utils/tripUtils';
import { sampleTrips } from '../utils/sampleTrips';
import { toEpoch } from '../utils/dateUtils';
import { animateLayout } from '../utils/animation';

const TripContext = createContext(null);

export const getTripsStorageKey = (userId) => `@fleetpulse/trips/${userId}`;

export function tripReducer(state, action) {
  switch (action.type) {
    case 'SET_TRIPS':
      return action.trips;
    case 'ADD_TRIP':
      return [action.trip, ...state];
    case 'UPDATE_TRIP':
      return state.map((trip) =>
        trip.tripID === action.id ? { ...trip, ...action.updates } : trip,
      );
    case 'DELETE_TRIP':
      return state.filter((trip) => trip.tripID !== action.id);
    default:
      return state;
  }
}

export function TripProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [trips, dispatch] = useReducer(tripReducer, []);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const tripsRef = useRef([]);
  const hydratedFor = useRef(null);

  const loadTrips = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      tripsRef.current = [];
      hydratedFor.current = null;
      dispatch({ type: 'SET_TRIPS', trips: [] });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');
    const key = getTripsStorageKey(targetUserId);
    let loaded = sampleTrips;

    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) loaded = parsed;
        else throw new Error('Corrupted trip data');
      } else {
        await AsyncStorage.setItem(key, JSON.stringify(loaded));
      }
    } catch {
      setError('Could not read trip history. Showing available trips.');
    }

    tripsRef.current = loaded;
    hydratedFor.current = targetUserId;
    dispatch({ type: 'SET_TRIPS', trips: loaded });
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    hydratedFor.current = null;

    if (!userId) {
      loadTrips(null);
      return undefined;
    }

    setIsLoading(true);
    (async () => {
      const key = getTripsStorageKey(userId);
      let loaded = sampleTrips;
      let message = '';

      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) loaded = parsed;
          else throw new Error('Corrupted trip data');
        } else {
          await AsyncStorage.setItem(key, JSON.stringify(loaded));
        }
      } catch {
        message = 'Could not read trip history. Showing available trips.';
      }

      if (active) {
        tripsRef.current = loaded;
        hydratedFor.current = userId;
        dispatch({ type: 'SET_TRIPS', trips: loaded });
        setError(message);
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  const commit = useCallback(
    (action, next) => {
      tripsRef.current = next;
      dispatch(action);
      if (userId && hydratedFor.current === userId) {
        AsyncStorage.setItem(getTripsStorageKey(userId), JSON.stringify(next)).catch(() =>
          setError('Could not save trip data locally.'),
        );
      }
    },
    [userId],
  );

  const addTrip = useCallback(
    (values) => {
      const driverName = (values.driverName || '').trim();
      const startLocation = (values.startLocation || '').trim();
      const endLocation = (values.endLocation || '').trim();

      if (!driverName || !startLocation || !endLocation) {
        return {
          ok: false,
          error: 'Driver name, start location and destination are required.',
        };
      }

      const distance = Number(values.distanceTravelled);
      if (!Number.isFinite(distance) || distance < 0) {
        return { ok: false, error: 'Distance must be a positive number.' };
      }

      const start = values.startTime ? toEpoch(values.startTime) : Date.now();
      const end = values.endTime ? toEpoch(values.endTime) : null;
      if (start === null || (end !== null && end < start)) {
        return { ok: false, error: 'End time cannot be before start time.' };
      }

      const trip = createTrip(
        { ...values, driverName, startLocation, endLocation, startTime: new Date(start).toISOString() },
        tripsRef.current,
      );
      animateLayout();
      commit({ type: 'ADD_TRIP', trip }, [trip, ...tripsRef.current]);
      return { ok: true, trip };
    },
    [commit],
  );

  const updateTrip = useCallback(
    (id, updates) => {
      const next = tripsRef.current.map((trip) =>
        trip.tripID === id ? { ...trip, ...updates } : trip,
      );
      commit({ type: 'UPDATE_TRIP', id, updates }, next);
    },
    [commit],
  );

  const deleteTrip = useCallback(
    (id) => {
      const next = tripsRef.current.filter((trip) => trip.tripID !== id);
      animateLayout();
      commit({ type: 'DELETE_TRIP', id }, next);
    },
    [commit],
  );

  const refreshTrips = useCallback(async () => {
    if (userId) await loadTrips(userId);
  }, [userId, loadTrips]);

  const clearError = useCallback(() => setError(''), []);

  const value = useMemo(
    () => ({
      trips,
      isLoading,
      error,
      clearError,
      addTrip,
      updateTrip,
      deleteTrip,
      refreshTrips,
      storageKey: userId ? getTripsStorageKey(userId) : null,
    }),
    [
      trips,
      isLoading,
      error,
      clearError,
      addTrip,
      updateTrip,
      deleteTrip,
      refreshTrips,
      userId,
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrips() {
  const context = useContext(TripContext);
  if (!context) {
    throw new Error('useTrips must be used within a TripProvider');
  }
  return context;
}
