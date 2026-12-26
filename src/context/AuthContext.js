import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const USERS_KEY = '@fleetpulse/users';
const CURRENT_USER_KEY = '@fleetpulse/currentUser';

const AuthContext = createContext(null);

function toPublicUser(user) {
  const { passwordHash, salt, ...publicFields } = user;
  return publicFields;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password, salt) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
    { encoding: Crypto.CryptoEncoding.HEX },
  );
}

async function readUsers() {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  // Incremented on login/register/logout so dependent state (navigation and
  // per-user data providers) is forced to reset with the session.
  const [sessionVersion, setSessionVersion] = useState(0);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const raw = await AsyncStorage.getItem(CURRENT_USER_KEY);
        if (active && raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed.id && parsed.email) {
            setUser(toPublicUser(parsed));
          } else if (active) {
            await AsyncStorage.removeItem(CURRENT_USER_KEY);
          }
        }
      } catch {
        try {
          await AsyncStorage.removeItem(CURRENT_USER_KEY);
        } catch {
          // Ignore storage errors while clearing corrupted session data.
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const clearError = useCallback(() => setError(''), []);

  const register = useCallback(async (values) => {
    setError('');

    try {
      const email = values.email.trim().toLowerCase();
      const users = await readUsers();

      if (users.some((stored) => stored.email === email)) {
        const message = 'Email already registered';
        setError(message);
        return { ok: false, error: message };
      }

      const salt = bytesToHex(Crypto.getRandomBytes(16));
      const passwordHash = await hashPassword(values.password, salt);
      const newUser = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: values.name.trim(),
        businessName: values.businessName.trim(),
        email,
        phone: values.phone.trim(),
        createdAt: new Date().toISOString(),
        salt,
        passwordHash,
      };

      await AsyncStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));

      const publicUser = toPublicUser(newUser);
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(publicUser));
      setUser(publicUser);
      setSessionVersion((version) => version + 1);
      return { ok: true, user: publicUser };
    } catch {
      const message = 'Unable to save account locally. Please try again.';
      setError(message);
      return { ok: false, error: message };
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setError('');

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const users = await readUsers();
      const found = users.find((stored) => stored.email === normalizedEmail);

      if (!found) {
        const message = 'No account found for this email';
        setError(message);
        return { ok: false, error: message };
      }

      const passwordHash = await hashPassword(password, found.salt);
      if (passwordHash !== found.passwordHash) {
        const message = 'Invalid password';
        setError(message);
        return { ok: false, error: message };
      }

      const publicUser = toPublicUser(found);
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(publicUser));
      setUser(publicUser);
      setSessionVersion((version) => version + 1);
      return { ok: true, user: publicUser };
    } catch {
      const message = 'Unable to sign in. Please try again.';
      setError(message);
      return { ok: false, error: message };
    }
  }, []);

  const logout = useCallback(async () => {
    let cleared = true;
    try {
      await AsyncStorage.removeItem(CURRENT_USER_KEY);
    } catch {
      cleared = false;
    }
    // Always clear in-memory session and bump the version so navigation and
    // all per-user contexts reset, even if AsyncStorage removal failed.
    setUser(null);
    setError(cleared ? '' : 'Session cleared in memory; local storage could not be updated.');
    setSessionVersion((version) => version + 1);
    return { ok: cleared };
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      error,
      sessionVersion,
      clearError,
      register,
      login,
      logout,
    }),
    [user, isLoading, error, sessionVersion, clearError, register, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
