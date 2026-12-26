import React from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { TripProvider } from './src/context/TripContext';
import { VehicleProvider } from './src/context/VehicleContext';
import { ToastProvider } from './src/components/ToastProvider';
import AppStack from './src/navigation/AppStack';
import AuthStack from './src/navigation/AuthStack';
import theme from './src/theme/theme';

const { colors, spacing, fontSizes } = theme;

function RootNavigator() {
  const { user, isLoading, sessionVersion } = useAuth();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <Text style={styles.loadingTitle}>FleetPulse</Text>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.spinner}
        />
        <Text style={styles.loadingText}>Restoring your session...</Text>
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer
      key={user ? `app-${user.id}-${sessionVersion}` : `auth-${sessionVersion}`}
    >
      {user ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SafeAreaProvider>
        <ToastProvider>
          <VehicleProvider>
            <TripProvider>
              <RootNavigator />
            </TripProvider>
          </VehicleProvider>
        </ToastProvider>
      </SafeAreaProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTitle: {
    fontSize: fontSizes.xxl + 4,
    fontWeight: '700',
    color: colors.text,
  },
  spinner: {
    marginTop: spacing.xl,
  },
  loadingText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginTop: spacing.md,
  },
});
