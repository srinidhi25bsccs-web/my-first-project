import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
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
import TripFormModal from '../components/TripFormModal';
import { useToast } from '../components/ToastProvider';
import { useTrips } from '../context/TripContext';
import { useVehicles } from '../context/VehicleContext';
import theme from '../theme/theme';
import { formatDuration } from '../utils/dateUtils';
import {
  calculateTotalDistance,
  filterTripsByPeriod,
  summarizeDriverPerformance,
} from '../utils/tripUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;
const PERIODS = ['Daily', 'Weekly', 'Monthly'];

export default function DriverPerformanceScreen({ navigation }) {
  const { trips, isLoading, error, clearError, refreshTrips } = useTrips();
  const { vehicles } = useVehicles();
  const { showToast } = useToast();
  const [period, setPeriod] = useState('Weekly');
  const [formVisible, setFormVisible] = useState(false);
  const [defaultDriver, setDefaultDriver] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const periodTrips = useMemo(
    () => filterTripsByPeriod(trips, period),
    [trips, period],
  );

  const drivers = useMemo(() => {
    const byDriver = new Map();
    periodTrips.forEach((trip) => {
      const name = trip.driverName || 'Unassigned';
      if (!byDriver.has(name)) byDriver.set(name, []);
      byDriver.get(name).push(trip);
    });

    return Array.from(byDriver.entries())
      .map(([name, driverTrips]) => ({
        name,
        ...summarizeDriverPerformance(driverTrips),
      }))
      .sort((a, b) => b.totalDistance - a.totalDistance);
  }, [periodTrips]);

  const totals = useMemo(() => {
    const completedTrips = periodTrips.filter(
      (trip) => trip.tripStatus === 'Completed',
    ).length;
    const summaries = drivers.map((driver) => driver);
    return {
      completedTrips,
      totalDistance: calculateTotalDistance(periodTrips),
      totalFuel: summaries.reduce((sum, d) => sum + d.fuelConsumed, 0),
      totalDrivingTime: summaries.reduce((sum, d) => sum + d.totalDrivingTime, 0),
      totalIdleTime: summaries.reduce((sum, d) => sum + d.idleTime, 0),
    };
  }, [periodTrips, drivers]);

  const maxDistance = Math.max(1, ...drivers.map((d) => d.totalDistance));

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshTrips();
    showToast(`${period} performance report refreshed.`, 'info');
    setRefreshing(false);
  };

  const handlePeriodChange = (next) => {
    setPeriod(next);
    showToast(`Showing ${next.toLowerCase()} driver report.`, 'info');
  };

  const openAddTrip = (driverName = null) => {
    setDefaultDriver(driverName);
    setFormVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <AppNavBar active="Drivers" navigation={navigation} />

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Driver Performance</Text>
            <Text style={styles.subtitle}>
              Trip completion, distance, fuel and driving time by driver.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => openAddTrip()}
            accessibilityRole="button"
            accessibilityLabel="Add trip from drivers page"
          >
            <Text style={styles.addButtonText}>+ Trip</Text>
          </TouchableOpacity>
        </View>

        <ErrorBanner
          message={error}
          onRetry={handleRefresh}
          onDismiss={clearError}
        />

        <View style={styles.periodRow}>
          {PERIODS.map((item) => {
            const active = period === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => handlePeriodChange(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoading && periodTrips.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Calculating performance...</Text>
          </View>
        ) : (
          <>
            <View style={styles.summaryCards}>
              <SummaryCard
                label="Total trips completed"
                value={String(totals.completedTrips)}
                accent={colors.success}
                background={colors.successBackground}
              />
              <SummaryCard
                label="Total distance travelled"
                value={`${totals.totalDistance} km`}
                accent={colors.primaryLight}
                background="rgba(37, 99, 235, 0.16)"
              />
            </View>

            <View style={styles.overviewRow}>
              <Text style={styles.overviewText}>
                ⛽ {Math.round(totals.totalFuel * 10) / 10} L fuel · ⏱{' '}
                {formatDuration(totals.totalDrivingTime)} driving
              </Text>
              <Text style={styles.overviewText}>
                Idle time: {formatDuration(totals.totalIdleTime)}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Distance by Driver</Text>
            {drivers.length === 0 ? (
              <EmptyState
                icon="◉"
                title={`No ${period.toLowerCase()} trips`}
                message="Add a trip to see driver performance for this period."
                actionTitle="Add Trip"
                onAction={() => openAddTrip()}
              />
            ) : (
              drivers.map((driver) => (
                <DriverCard
                  key={driver.name}
                  driver={driver}
                  maxDistance={maxDistance}
                  onAddTrip={() => openAddTrip(driver.name)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      <TripFormModal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        vehicles={vehicles}
        defaults={
          defaultDriver
            ? { vehicleID: vehicles.find((v) => v.driverName === defaultDriver)?.id }
            : {}
        }
      />
    </SafeAreaView>
  );
}

function SummaryCard({ label, value, accent, background }) {
  return (
    <View
      style={[styles.summaryCard, { backgroundColor: background, borderColor: accent }]}
    >
      <Text style={[styles.summaryValue, { color: accent }]}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function DriverCard({ driver, maxDistance, onAddTrip }) {
  const barWidth = Math.max(4, Math.round((driver.totalDistance / maxDistance) * 100));
  const completionColor =
    driver.completionRate >= 80
      ? colors.success
      : driver.completionRate >= 50
        ? colors.warning
        : colors.danger;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.identity}>
          <Text style={styles.driverName}>{driver.name}</Text>
          <Text style={[styles.completion, { color: completionColor }]}>
            {driver.completedTrips}/{driver.totalTrips} trips completed ·{' '}
            {driver.completionRate}%
          </Text>
        </View>
        <TouchableOpacity
          onPress={onAddTrip}
          style={styles.cardAdd}
          accessibilityRole="button"
          accessibilityLabel={`Add trip for ${driver.name}`}
        >
          <Text style={styles.cardAddText}>+ Trip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${barWidth}%` }]} />
      </View>
      <Text style={styles.barCaption}>{driver.totalDistance} km travelled</Text>

      <View style={styles.metrics}>
        <Text style={styles.metric}>Trips: {driver.totalTrips}</Text>
        <Text style={styles.metric}>Fuel: {Math.round(driver.fuelConsumed * 10) / 10} L</Text>
        <Text style={styles.metric}>Drive: {formatDuration(driver.totalDrivingTime)}</Text>
        <Text style={styles.metric}>Idle: {formatDuration(driver.idleTime)}</Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${driver.completionRate}%`, backgroundColor: completionColor },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: spacing.xs,
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  addButtonText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.text,
  },
  periodRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  chipTextActive: {
    color: colors.text,
    fontWeight: '700',
  },
  loading: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  loadingText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginTop: spacing.md,
  },
  summaryCards: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginRight: spacing.sm,
  },
  summaryValue: {
    fontSize: fontSizes.xxl,
    fontWeight: '700',
  },
  summaryLabel: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: spacing.xs,
  },
  overviewRow: {
    marginBottom: spacing.lg,
  },
  overviewText: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  identity: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  driverName: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  completion: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    marginTop: 2,
  },
  cardAdd: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  cardAddText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  barTrack: {
    height: 10,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borderRadius.round,
    backgroundColor: colors.primary,
  },
  barCaption: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: spacing.xs,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  metric: {
    fontSize: fontSizes.xs,
    color: colors.secondaryLight,
    marginRight: spacing.md,
    marginBottom: spacing.xs,
  },
  progressTrack: {
    height: 5,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: borderRadius.round,
  },
});
