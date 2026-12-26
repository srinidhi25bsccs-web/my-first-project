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
import { useToast } from '../components/ToastProvider';
import { useTrips } from '../context/TripContext';
import { useVehicles } from '../context/VehicleContext';
import theme from '../theme/theme';
import { formatDate } from '../utils/dateUtils';
import {
  ALERT_LEVELS,
  filterAlertsByLevel,
  getFuelMetrics,
  getVehicleAlertStatus,
  markVehicleServiced,
} from '../utils/fuelUtils';
import { animateLayout } from '../utils/animation';

const { colors, spacing, borderRadius, fontSizes } = theme;
const FILTERS = ['all', ALERT_LEVELS.CRITICAL, ALERT_LEVELS.WARNING, ALERT_LEVELS.NORMAL];

export default function FuelMaintenanceScreen({ navigation }) {
  const { vehicles, isLoading, updateVehicle, lastError, refreshLocation } = useVehicles();
  const { trips } = useTrips();
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const entries = useMemo(
    () => filterAlertsByLevel(vehicles, filter),
    [vehicles, filter],
  );

  const counts = useMemo(
    () => ({
      critical: vehicles.filter((v) => getVehicleAlertStatus(v).level === ALERT_LEVELS.CRITICAL).length,
      warning: vehicles.filter((v) => getVehicleAlertStatus(v).level === ALERT_LEVELS.WARNING).length,
      normal: vehicles.filter((v) => getVehicleAlertStatus(v).level === ALERT_LEVELS.NORMAL).length,
    }),
    [vehicles],
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLocation();
    showToast('Fuel and maintenance data refreshed.', 'info');
    setRefreshing(false);
  };

  const handleService = (vehicle) => {
    animateLayout();
    updateVehicle(vehicle.id, markVehicleServiced(vehicle));
    showToast(`${vehicle.vehicleNumber} marked as serviced.`, 'success');
  };

  const handleRefuel = (vehicle) => {
    updateVehicle(vehicle.id, { fuelLevel: 100 });
    showToast(`${vehicle.vehicleNumber} refuelled to 100%.`, 'success');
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
        <AppNavBar active="Fuel" navigation={navigation} />

        <Text style={styles.title}>Fuel & Maintenance</Text>
        <Text style={styles.subtitle}>
          Live fuel levels, usage estimates and service alerts.
        </Text>

        <ErrorBanner message={lastError} onRetry={handleRefresh} />

        <View style={styles.summary}>
          <SummaryTile label="Critical" value={counts.critical} color={colors.danger} background={colors.dangerBackground} />
          <SummaryTile label="Warnings" value={counts.warning} color={colors.warning} background={colors.warningBackground} />
          <SummaryTile label="Normal" value={counts.normal} color={colors.success} background={colors.successBackground} />
        </View>

        <View style={styles.filters}>
          {FILTERS.map((item) => {
            const active = filter === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilter(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item === 'all' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isLoading && vehicles.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : entries.length === 0 ? (
          <EmptyState
            icon="⛽"
            title="No matching alerts"
            message="No vehicles match this alert filter."
            actionTitle="Show All"
            onAction={() => setFilter('all')}
          />
        ) : (
          entries.map(({ vehicle, alert }) => (
            <VehicleMonitorCard
              key={vehicle.id}
              vehicle={vehicle}
              alert={alert}
              metrics={getFuelMetrics(vehicle, trips)}
              onService={() => handleService(vehicle)}
              onRefuel={() => handleRefuel(vehicle)}
              onSelect={() => navigation.navigate('Map', { vehicleId: vehicle.id })}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryTile({ label, value, color, background }) {
  return (
    <View style={[styles.tile, { backgroundColor: background, borderColor: color }]}>
      <Text style={[styles.tileValue, { color }]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function VehicleMonitorCard({
  vehicle,
  alert,
  metrics,
  onService,
  onRefuel,
  onSelect,
}) {
  const barColor =
    alert.level === ALERT_LEVELS.CRITICAL
      ? colors.danger
      : alert.level === ALERT_LEVELS.WARNING
        ? colors.warning
        : colors.success;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <TouchableOpacity style={styles.identity} onPress={onSelect}>
          <Text style={styles.number}>{vehicle.vehicleNumber}</Text>
          <Text style={styles.name}>{vehicle.vehicleName}</Text>
        </TouchableOpacity>
        <View
          style={[
            styles.alertBadge,
            { backgroundColor: alert.background, borderColor: alert.color },
          ]}
        >
          <Text style={[styles.alertText, { color: alert.color }]}>
            {alert.label}
          </Text>
        </View>
      </View>

      {alert.reasons.map((reason) => (
        <Text key={reason} style={[styles.reason, { color: alert.color }]}>
          • {reason}
        </Text>
      ))}

      <View style={styles.fuelHeader}>
        <Text style={styles.labelText}>Fuel Level</Text>
        <Text style={[styles.fuelValue, { color: barColor }]}>
          {Math.round(metrics.fuelLevel)}% · {metrics.fuelLitres} L
        </Text>
      </View>
      <View style={styles.fuelTrack}>
        <View
          style={[
            styles.fuelFill,
            { width: `${metrics.fuelLevel}%`, backgroundColor: barColor },
          ]}
        />
      </View>

      <View style={styles.metrics}>
        <Text style={styles.metric}>Consumed: {metrics.fuelConsumed} L</Text>
        <Text style={styles.metric}>
          Est. usage: {metrics.estimatedFuelUsage} L / {metrics.projectedDistance} km
        </Text>
        <Text style={styles.metric}>Est. range: {metrics.estimatedRangeKm} km</Text>
      </View>

      <View style={styles.maintenance}>
        <Text style={styles.sectionLabel}>Maintenance</Text>
        <Text style={styles.detail}>
          Status: <Text style={styles.detailValue}>{alert.maintenance.status}</Text>
        </Text>
        <Text style={styles.detail}>
          Last service:{' '}
          <Text style={styles.detailValue}>
            {formatDate(alert.maintenance.lastServiceDate)}
          </Text>
        </Text>
        <Text style={styles.detail}>
          Service due:{' '}
          <Text
            style={[
              styles.detailValue,
              {
                color: alert.maintenance.isOverdue
                  ? colors.danger
                  : alert.maintenance.isDueSoon
                    ? colors.warning
                    : colors.text,
              },
            ]}
          >
            {formatDate(alert.maintenance.serviceDueDate)}
            {alert.maintenance.daysUntilDue !== null
              ? ` (${alert.maintenance.daysUntilDue >= 0 ? 'in' : ''} ${alert.maintenance.daysUntilDue}d)`
              : ''}
          </Text>
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={onRefuel}
          accessibilityRole="button"
          accessibilityLabel={`Refuel ${vehicle.vehicleNumber}`}
        >
          <Text style={styles.actionText}>Refuel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.serviceButton]}
          onPress={onService}
          accessibilityRole="button"
          accessibilityLabel={`Mark ${vehicle.vehicleNumber} serviced`}
        >
          <Text style={styles.actionText}>Mark Serviced</Text>
        </TouchableOpacity>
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
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  loading: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  summary: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  tile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginRight: spacing.sm,
  },
  tileValue: {
    fontSize: fontSizes.xl,
    fontWeight: '700',
  },
  tileLabel: {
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  identity: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  number: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  name: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: 2,
  },
  alertBadge: {
    borderWidth: 1,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  alertText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  reason: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  fuelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  labelText: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
  },
  fuelValue: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  fuelTrack: {
    height: 7,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fuelFill: {
    height: '100%',
    borderRadius: borderRadius.round,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  metric: {
    fontSize: fontSizes.xs,
    color: colors.secondaryLight,
    marginRight: spacing.md,
    marginBottom: spacing.xs,
  },
  maintenance: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  detail: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginBottom: 2,
  },
  detailValue: {
    color: colors.text,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.secondary,
    marginRight: spacing.sm,
  },
  serviceButton: {
    borderColor: colors.primaryLight,
    marginRight: 0,
  },
  actionText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.secondaryLight,
  },
});
