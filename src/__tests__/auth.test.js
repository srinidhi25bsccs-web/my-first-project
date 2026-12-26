import AsyncStorage from '@react-native-async-storage/async-storage';

import { createHarness, VALID_REGISTER } from './helpers/appHarness';

describe('authentication', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('registers, stores hashed credentials, logs in and logs out cleanly', async () => {
    const harness = await createHarness().mount();
    expect(harness.current.auth.isLoading).toBe(false);
    expect(harness.current.auth.user).toBeNull();

    const registered = await harness.run(() =>
      harness.current.auth.register(VALID_REGISTER),
    );
    expect(registered.result.ok).toBe(true);
    expect(registered.auth.user.email).toBe(VALID_REGISTER.email);
    expect(registered.auth.user.passwordHash).toBeUndefined();
    expect(registered.auth.sessionVersion).toBe(1);
    expect(AsyncStorage.__store.has('@fleetpulse/currentUser')).toBe(true);

    const storedUsers = JSON.parse(AsyncStorage.__store.get('@fleetpulse/users'));
    expect(storedUsers[0].passwordHash).toContain('hash:');
    expect(storedUsers[0].passwordHash).not.toContain(VALID_REGISTER.password);

    // Logout must clear both in-memory session and persisted session key.
    const loggedOut = await harness.run(() => harness.current.auth.logout());
    expect(loggedOut.result.ok).toBe(true);
    expect(loggedOut.auth.user).toBeNull();
    expect(loggedOut.auth.sessionVersion).toBe(2);
    expect(AsyncStorage.__store.has('@fleetpulse/currentUser')).toBe(false);

    const loggedIn = await harness.run(() =>
      harness.current.auth.login({
        email: VALID_REGISTER.email,
        password: VALID_REGISTER.password,
      }),
    );
    expect(loggedIn.result.ok).toBe(true);
    expect(loggedIn.auth.user.name).toBe(VALID_REGISTER.name);
    expect(loggedIn.auth.sessionVersion).toBe(3);

    await harness.unmount();
  });

  test('rejects duplicate emails and invalid passwords', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));

    const duplicate = await harness.run(() =>
      harness.current.auth.register(VALID_REGISTER),
    );
    expect(duplicate.result.ok).toBe(false);
    expect(duplicate.auth.error).toBe('Email already registered');

    const wrongPassword = await harness.run(() =>
      harness.current.auth.login({
        email: VALID_REGISTER.email,
        password: 'WrongPassword!',
      }),
    );
    expect(wrongPassword.result.ok).toBe(false);
    expect(wrongPassword.auth.error).toBe('Invalid password');

    const unknown = await harness.run(() =>
      harness.current.auth.login({
        email: 'nobody@metro.example',
        password: 'Password123!',
      }),
    );
    expect(unknown.auth.error).toBe('No account found for this email');
    await harness.unmount();
  });

  test('restores a valid session and discards corrupted session data', async () => {
    await AsyncStorage.setItem('@fleetpulse/currentUser', JSON.stringify({ id: 'u1', email: 'a@b.com', name: 'A' }));
    let harness = await createHarness().mount();
    expect(harness.current.auth.user?.id).toBe('u1');
    await harness.unmount();

    await AsyncStorage.setItem('@fleetpulse/currentUser', '{bad-json');
    harness = await createHarness().mount();
    expect(harness.current.auth.user).toBeNull();
    expect(AsyncStorage.__store.has('@fleetpulse/currentUser')).toBe(false);
    await harness.unmount();
  });

  test('still clears in-memory session when AsyncStorage removal fails', async () => {
    const harness = await createHarness().mount();
    await harness.run(() => harness.current.auth.register(VALID_REGISTER));
    AsyncStorage.removeItem.mockRejectedValueOnce(new Error('storage failure'));

    const result = await harness.run(() => harness.current.auth.logout());
    expect(result.result.ok).toBe(false);
    expect(result.auth.user).toBeNull();
    expect(result.auth.error).toMatch(/Session cleared/);
    await harness.unmount();
  });
});
