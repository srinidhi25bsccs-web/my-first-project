import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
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
import {
  calculateTotalDistance,
  calculateTotalFuelConsumed,
  filterTripsByStatus,
  formatTripDates,
  formatTripDuration,
} from '../utils/tripUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;
const STATUS_FILTERS = ['All', 'Completed', 'In Progress', 'Cancelled'];

const TRIP_STATUS_COLORS = {
  Completed: colors.success,
  'In Progress': colors.primaryLight,
  Cancelled: colors.danger,
};

function StatPill({ label, value }) {
  return (
    <View style={styles.statPill}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function TripCard({ trip }) {
  const dates = formatTripDates(trip);
  const statusColor = TRIP_STATUS_COLORS[trip.tripStatus] || colors.mutedText;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.route}>
          <Text style={styles.location} numberOfLines={1}>
            {trip.startLocation}
          </Text>
          <Text style={styles.arrow}>→</Text>
          <Text style={styles.location} numberOfLines={1}>
            {trip.endLocation}
          </Text>
        </View>
        <View style={[styles.statusBadge, { borderColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {trip.tripStatus}
          </Text>
        </View>
      </View>

      <Text style={styles.driver}>Driver: {trip.driverName}</Text>
      <Text style={styles.dateLine}>
        {dates.start} → {dates.end}
      </Text>

      <View style={styles.metrics}>
        <Text style={styles.metric}>⏱ {formatTripDuration(trip)}</Text>
        <Text style={styles.metric}>↗ {trip.distanceTravelled} km</Text>
        <Text style={styles.metric}>⛽ {trip.fuelConsumed} L</Text>
      </View>
    </View>
  );
}

export default function TripsScreen({ navigation }) {
  const { trips, isLoading, error, clearError, refreshTrips } = useTrips();
  const { vehicles } = useVehicles();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('All');
  const [formVisible, setFormVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(
    () => filterTripsByStatus(trips, statusFilter),
    [trips, statusFilter],
  );
  const totals = useMemo(
    () => ({
      distance: calculateTotalDistance(filtered),
      fuel: calculateTotalFuelConsumed(filtered),
    }),
    [filtered],
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshTrips();
    showToast('Trip history refreshed.', 'info');
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.content}>
        <AppNavBar active="Trips" navigation={navigation} />

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Trip History</Text>
            <Text style={styles.subtitle}>
              Previous routes, travel details and fuel usage.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setFormVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Add trip"
          >
            <Text style={styles.addButtonText}>+ Trip</Text>
          </TouchableOpacity>
        </View>

        <ErrorBanner
          message={error}
          onRetry={handleRefresh}
          onDismiss={clearError}
        />

        <View style={styles.statsRow}>
          <StatPill label="Trips" value={String(filtered.length)} />
          <StatPill label="Total Distance" value={`${totals.distance} km`} />
          <StatPill label="Fuel Used" value={`${totals.fuel} L`} />
        </View>

        <View style={styles.filters}>
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <TouchableOpacity
                key={status}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setStatusFilter(status)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {status}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoading && trips.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading trip history...</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.tripID}
            renderItem={({ item }) => <TripCard trip={item} />}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="↗"
                title="No trips found"
                message="There are no trips for this filter yet. Add a new trip to get started."
                actionTitle="Add Trip"
                onAction={() => setFormVisible(true)}
              />
            }
          />
        )}
      </View>

      <TripFormModal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        vehicles={vehicles}
      />
    </SafeAreaView>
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
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  statPill: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginRight: spacing.sm,
  },
  statValue: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: 2,
  },
  filters: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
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
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.mutedText,
  },
  chipTextActive: {
    color: colors.text,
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
  listContent: {
    paddingBottom: spacing.xxxl,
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
  route: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.sm,
  },
  location: {
    flex: 1,
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.text,
  },
  arrow: {
    fontSize: fontSizes.md,
    color: colors.primaryLight,
    marginHorizontal: spacing.xs,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  driver: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: spacing.sm,
  },
  dateLine: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: 2,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
  },
  metric: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    color: colors.secondaryLight,
  },
});
