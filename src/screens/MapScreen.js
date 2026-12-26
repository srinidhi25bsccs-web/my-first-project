import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import FleetMap from '../components/FleetMap';
import { useToast } from '../components/ToastProvider';
import {
  formatLastUpdated,
  STATUS_COLORS,
} from '../components/VehicleCard';
import { useVehicles } from '../context/VehicleContext';
import theme from '../theme/theme';
import { VEHICLE_STATUSES } from '../utils/sampleVehicles';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function MapScreen({ navigation, route }) {
  const {
    vehicles,
    isLoading,
    deleteVehicle,
    updateStatus,
    liveLocation,
    locationSource,
    refreshLocation,
    trackingEnabled,
    setTrackingEnabled,
    lastError,
    setLastError,
  } = useVehicles();
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState(
    route?.params?.vehicleId || vehicles[0]?.id || null,
  );
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (selectedId && vehicles.some((v) => v.id === selectedId)) return;
    setSelectedId(vehicles[0]?.id || null);
  }, [vehicles, selectedId]);

  const selected = vehicles.find((v) => v.id === selectedId) || null;
  const statusStyle = selected
    ? STATUS_COLORS[selected.status] || {
        text: colors.mutedText,
        background: colors.surface,
      }
    : null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLocation();
    showToast('Vehicle locations refreshed.', 'info');
    setRefreshing(false);
  };

  const handleStatusChange = (vehicle, status) => {
    if (vehicle.status === status) return;
    updateStatus(vehicle.id, status);
    showToast(`${vehicle.vehicleNumber} set to ${status}.`, 'success');
  };

  const toggleTracking = () => {
    setTrackingEnabled(!trackingEnabled);
    showToast(
      trackingEnabled ? 'Live tracking paused.' : 'Live tracking resumed.',
      'info',
    );
  };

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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <AppNavBar active="Map" navigation={navigation} />

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Fleet Map</Text>
            <View style={styles.subtitleRow}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: trackingEnabled
                      ? colors.success
                      : colors.mutedText,
                  },
                ]}
              />
              <Text style={styles.subtitle}>
                {locationSource === 'gps'
                  ? 'Device GPS'
                  : 'Simulated coordinates'}
                {' · '}
                {liveLocation.latitude.toFixed(4)},{' '}
                {liveLocation.longitude.toFixed(4)}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={toggleTracking}
            accessibilityRole="button"
            accessibilityLabel={
              trackingEnabled ? 'Pause tracking' : 'Resume tracking'
            }
          >
            <Text style={styles.headerAction}>
              {trackingEnabled ? 'Pause' : 'Resume'}
            </Text>
          </TouchableOpacity>
        </View>

        <ErrorBanner
          message={lastError}
          onRetry={handleRefresh}
          onDismiss={() => setLastError('')}
        />

        {isLoading && vehicles.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading fleet locations...</Text>
          </View>
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon="◈"
            title="No vehicles on the map"
            message="Add a vehicle to start tracking its live location and status."
            actionTitle="Add Vehicle"
            onAction={() => navigation.navigate('AddVehicle')}
          />
        ) : (
          <>
            <View style={styles.mapSection}>
              <FleetMap
                vehicles={vehicles}
                liveLocation={liveLocation}
                locationSource={locationSource}
                selectedVehicleId={selectedId}
                onSelectVehicle={(vehicle) => setSelectedId(vehicle.id)}
                height={300}
              />
            </View>

            <Text style={styles.sectionTitle}>Select Vehicle</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.selector}
            >
              {vehicles.map((vehicle) => {
                const selectedChip = vehicle.id === selectedId;
                const dotColor =
                  (STATUS_COLORS[vehicle.status] || {}).text || colors.mutedText;
                return (
                  <TouchableOpacity
                    key={vehicle.id}
                    style={[
                      styles.selectorChip,
                      selectedChip && styles.selectorChipActive,
                    ]}
                    onPress={() => setSelectedId(vehicle.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedChip }}
                  >
                    <View
                      style={[
                        styles.selectorDot,
                        { backgroundColor: dotColor },
                      ]}
                    />
                    <Text style={styles.selectorText}>
                      {vehicle.vehicleNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {selected ? (
              <View style={styles.detailCard}>
                <View style={styles.detailHeader}>
                  <View style={styles.detailIdentity}>
                    <Text style={styles.detailNumber}>
                      {selected.vehicleNumber}
                    </Text>
                    <Text style={styles.detailName}>{selected.vehicleName}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: statusStyle.background },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: statusStyle.text },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: statusStyle.text },
                      ]}
                    >
                      {selected.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Last known location</Text>
                  <Text style={styles.coordValue}>
                    {Number(selected.latitude).toFixed(4)},{' '}
                    {Number(selected.longitude ?? selected.longtitude).toFixed(4)}
                  </Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Driver</Text>
                  <Text style={styles.coordValue}>
                    {selected.driverName || 'Unassigned'}
                  </Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Last updated</Text>
                  <Text style={styles.coordValue}>
                    {formatLastUpdated(selected.lastUpdated)}
                  </Text>
                </View>

                <Text style={styles.statusLabel}>Update Status</Text>
                <View style={styles.statusChips}>
                  {VEHICLE_STATUSES.map((status) => {
                    const active = selected.status === status;
                    const color = (STATUS_COLORS[status] || {}).text;
                    return (
                      <TouchableOpacity
                        key={status}
                        style={[
                          styles.statusChip,
                          active && {
                            borderColor: color,
                            backgroundColor: (STATUS_COLORS[status] || {})
                              .background,
                          },
                        ]}
                        onPress={() => handleStatusChange(selected, status)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text
                          style={[styles.statusChipText, active && { color }]}
                        >
                          {status}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.detailActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() =>
                      navigation.navigate('AddVehicle', { vehicle: selected })
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Edit selected vehicle"
                  >
                    <Text style={styles.editButtonText}>Edit Vehicle</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => confirmDelete(selected)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete selected vehicle"
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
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
    paddingRight: spacing.sm,
  },
  title: {
    fontSize: fontSizes.xxl + 4,
    fontWeight: '700',
    color: colors.text,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  subtitle: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    flex: 1,
  },
  headerAction: {
    fontSize: fontSizes.md,
    color: colors.primaryLight,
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
  mapSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  selector: {
    paddingBottom: spacing.md,
  },
  selectorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  selectorChipActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(37, 99, 235, 0.16)',
  },
  selectorDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  selectorText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.text,
  },
  detailCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  detailIdentity: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  detailNumber: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  detailName: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  statusText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  coordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  coordLabel: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
  },
  coordValue: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
  statusLabel: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  statusChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statusChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  statusChipText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.mutedText,
  },
  detailActions: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  editButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    marginRight: spacing.sm,
  },
  editButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.text,
  },
  deleteButton: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerBackground,
  },
  deleteButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.danger,
  },
});
