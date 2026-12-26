// Shared Jest setup for FleetPulse.
// jest-expo supplies React Native and Expo module mocks; use a deterministic
// in-memory AsyncStorage so per-user keys and failures can be asserted.

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __store: store,
    getItem: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    setItem: jest.fn(async (key, value) => {
      store.set(key, value);
    }),
    removeItem: jest.fn(async (key) => {
      store.delete(key);
    }),
    clear: jest.fn(async () => {
      store.clear();
    }),
    getAllKeys: jest.fn(async () => Array.from(store.keys())),
  };
});

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
  CryptoEncoding: { HEX: 'hex' },
  digestStringAsync: jest.fn(async (_algorithm, input) => `hash:${input.length}`),
  getRandomBytes: jest.fn(() => new Uint8Array(16).fill(7)),
}));

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 37.7749, longitude: -122.4194 },
  })),
}));
