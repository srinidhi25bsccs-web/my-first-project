import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppNavBar from '../components/AppNavBar';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import FleetMap from '../components/FleetMap';
import { useToast } from '../components/ToastProvider';
import VehicleCard, { formatLastUpdated } from '../components/VehicleCard';
import { useAuth } from '../context/AuthContext';
import { useVehicles } from '../context/VehicleContext';
import theme from '../theme/theme';
import { getVehicleAlertStatus } from '../utils/fuelUtils';
import { groupVehicles, SECTION_META } from '../utils/groupVehicles';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const {
    vehicles,
    isLoading,
    deleteVehicle,
    liveLocation,
    locationSource,
    refreshLocation,
    trackingEnabled,
    setTrackingEnabled,
    lastError,
    setLastError,
  } = useVehicles();
  const { showToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const summaryItems = useMemo(
    () => [
      {
        title: 'Total Vehicles',
        value: String(vehicles.length),
        symbol: '▣',
        accent: colors.primaryLight,
        background: 'rgba(37, 99, 235, 0.16)',
      },
      {
        title: 'Active Vehicles',
        value: String(vehicles.filter((v) => v.status === 'Moving').length),
        symbol: '▶',
        accent: colors.success,
        background: colors.successBackground,
      },
      {
        title: 'In Maintenance',
        value: String(
          vehicles.filter((v) => v.status === 'Under Maintenance').length,
        ),
        symbol: '⚙',
        accent: colors.warning,
        background: colors.warningBackground,
      },
      {
        title: 'Total Drivers',
        value: String(new Set(vehicles.map((v) => v.driverId)).size),
        symbol: '◉',
        accent: colors.secondaryLight,
        background: 'rgba(20, 184, 166, 0.16)',
      },
    ],
    [vehicles],
  );

  const sections = useMemo(() => groupVehicles(vehicles), [vehicles]);
  const alerts = useMemo(() => {
    const statuses = vehicles.map((v) => getVehicleAlertStatus(v));
    return {
      critical: statuses.filter((s) => s.level === 'critical').length,
      warning: statuses.filter((s) => s.level === 'warning').length,
    };
  }, [vehicles]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const confirmLogout = () =>
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          const result = await logout();
          showToast(
            result.ok ? 'You have been logged out.' : 'Session cleared locally.',
            result.ok ? 'success' : 'warning',
          );
        },
      },
    ]);

  const confirmDelete = (vehicle) =>
    Alert.alert(
      'Delete Vehicle',
      `Remove ${vehicle.vehicleNumber} (${vehicle.vehicleName}) from your fleet?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const removed = deleteVehicle(vehicle.id);
            showToast(
              removed
                ? `${vehicle.vehicleNumber} deleted.`
                : 'Vehicle could not be deleted.',
              removed ? 'success' : 'error',
            );
          },
        },
      ],
    );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLocation();
    showToast('Dashboard updated.', 'info');
    setRefreshing(false);
  };

  const toggleTracking = () => {
    setTrackingEnabled(!trackingEnabled);
    showToast(
      trackingEnabled ? 'Live tracking paused.' : 'Live tracking resumed.',
      'info',
    );
  };

  const allMeta = SECTION_META.All;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>Welcome, {user?.name}</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={confirmLogout}
            accessibilityRole="button"
            accessibilityLabel="Logout"
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <AppNavBar active="Dashboard" navigation={navigation} />

        {isLoading && vehicles.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading your fleet...</Text>
          </View>
        ) : (
          <>
            <View style={styles.summaryContainer}>
              {summaryItems.map((item) => (
                <SummaryCard key={item.title} {...item} />
              ))}
            </View>

            {alerts.critical + alerts.warning > 0 ? (
              <TouchableOpacity
                style={styles.alertBanner}
                onPress={() => navigation.navigate('Fuel')}
                accessibilityRole="button"
                accessibilityLabel="View fuel and maintenance alerts"
              >
                <Text style={styles.alertBannerText}>
                  ⚠ {alerts.critical} critical · {alerts.warning} warning alert
                  {alerts.critical + alerts.warning === 1 ? '' : 's'}
                </Text>
                <Text style={styles.alertBannerAction}>Review →</Text>
              </TouchableOpacity>
            ) : null}

            <ErrorBanner
              message={lastError}
              onRetry={handleRefresh}
              onDismiss={() => setLastError('')}
            />

            <View style={styles.liveCard}>
              <View style={styles.liveHeader}>
                <View style={styles.liveTitleRow}>
                  <View
                    style={[
                      styles.liveIndicator,
                      {
                        backgroundColor: trackingEnabled
                          ? colors.success
                          : colors.mutedText,
                      },
                    ]}
                  />
                  <Text style={styles.liveTitle}>Live Tracking</Text>
                  <Text style={styles.sourceBadge}>
                    {locationSource === 'gps' ? 'GPS' : 'SIMULATED'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={toggleTracking}
                  accessibilityRole="button"
                  accessibilityLabel={
                    trackingEnabled ? 'Pause tracking' : 'Resume tracking'
                  }
                >
                  <Text style={styles.liveAction}>
                    {trackingEnabled ? 'Pause' : 'Resume'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.coordinates}>
                {liveLocation.latitude.toFixed(4)},{' '}
                {liveLocation.longitude.toFixed(4)}
              </Text>
              <Text style={styles.lastUpdated}>
                Updated {formatLastUpdated(new Date().toISOString())}
              </Text>

              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => navigation.navigate('Map')}
                accessibilityRole="button"
                accessibilityLabel="Open full map"
              >
                <FleetMap
                  vehicles={vehicles}
                  liveLocation={liveLocation}
                  locationSource={locationSource}
                  height={150}
                  showLegend={false}
                />
              </TouchableOpacity>
            </View>

            <SectionList
              sections={sections}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <VehicleCard
                  vehicle={item}
                  onPress={() => navigation.navigate('AddVehicle', { vehicle: item })}
                  onLongPress={() => confirmDelete(item)}
                />
              )}
              renderSectionHeader={({ section }) => (
                <View style={styles.sectionHeader}>
                  <View
                    style={[
                      styles.sectionDot,
                      { backgroundColor: section.accent },
                    ]}
                  />
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text
                    style={[
                      styles.sectionCount,
                      { backgroundColor: section.background, color: section.accent },
                    ]}
                  >
                    {section.count}
                  </Text>
                </View>
              )}
              ListHeaderComponent={
                <View style={styles.allHeader}>
                  <View
                    style={[
                      styles.sectionDot,
                      { backgroundColor: allMeta.accent },
                    ]}
                  />
                  <Text style={styles.allHeaderTitle}>All Vehicles</Text>
                  <Text
                    style={[
                      styles.sectionCount,
                      {
                        backgroundColor: allMeta.background,
                        color: allMeta.accent,
                      },
                    ]}
                  >
                    {vehicles.length}
                  </Text>
                </View>
              }
              ListEmptyComponent={
                <EmptyState
                  icon="▣"
                  title="No vehicles yet"
                  message="Tap + to register your first fleet vehicle."
                  actionTitle="Add Vehicle"
                  onAction={() => navigation.navigate('AddVehicle')}
                />
              }
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.primary}
                />
              }
              showsVerticalScrollIndicator={false}
              stickySectionHeadersEnabled={false}
            />
          </>
        )}
      </View>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddVehicle')}
        accessibilityRole="button"
        accessibilityLabel="Add vehicle"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function SummaryCard({ title, value, symbol, accent, background }) {
  return (
    <View style={styles.card}>
      <View style={[styles.iconBadge, { backgroundColor: background }]}>
        <Text style={[styles.symbol, { color: accent }]}>{symbol}</Text>
      </View>
      <Text style={styles.cardValue}>{value}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginTop: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  greeting: {
    fontSize: fontSizes.xxl,
    fontWeight: '700',
    color: colors.text,
  },
  date: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: spacing.xs,
  },
  logoutButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.danger,
  },
  summaryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  card: {
    width: '48%',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  symbol: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  cardValue: {
    fontSize: fontSizes.display,
    fontWeight: '700',
    color: colors.text,
  },
  cardTitle: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: spacing.xs,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.warningBackground,
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  alertBannerText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.warning,
    flex: 1,
  },
  alertBannerAction: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.text,
  },
  liveCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  liveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  liveTitle: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.text,
  },
  sourceBadge: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.secondaryLight,
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.round,
    marginLeft: spacing.sm,
  },
  coordinates: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.primaryLight,
    marginTop: spacing.xs,
  },
  lastUpdated: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  liveAction: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  allHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  allHeaderTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  sectionCount: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
  },
  listContent: {
    paddingBottom: spacing.xxxl + spacing.xxl,
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  fabText: {
    fontSize: fontSizes.display,
    fontWeight: '400',
    color: colors.text,
    lineHeight: fontSizes.display + 4,
  },
});
