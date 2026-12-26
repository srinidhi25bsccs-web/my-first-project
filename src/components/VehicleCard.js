import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import theme from '../theme/theme';
import { STATUS_COLORS, DEFAULT_STATUS_COLOR } from '../utils/statusColors';

const { colors, spacing, borderRadius, fontSizes } = theme;

export { STATUS_COLORS };

export function formatLastUpdated(value) {
  if (!value) return 'Unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function fuelColor(level) {
  if (level <= 20) return colors.danger;
  if (level <= 40) return colors.warning;
  return colors.secondary;
}

export default function VehicleCard({ vehicle, onPress, onLongPress }) {
  const {
    vehicleNumber,
    vehicleName,
    vehicleType,
    driverName,
    status,
    fuelLevel = 0,
    latitude,
    longtitude,
    longitude,
    lastUpdated,
  } = vehicle;

  const statusStyle = STATUS_COLORS[status] || DEFAULT_STATUS_COLOR;
  const clampedFuel = Math.max(0, Math.min(100, Number(fuelLevel) || 0));
  const lat = Number(latitude);
  const lng = Number(longitude ?? longtitude);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const Wrapper = onPress || onLongPress ? TouchableOpacity : View;

  return (
    <Wrapper
      style={styles.card}
      {...(onPress || onLongPress
        ? { onPress, onLongPress, activeOpacity: 0.85 }
        : {})}
    >
      <View style={styles.topRow}>
        <View style={styles.identity}>
          <Text style={styles.vehicleNumber}>{vehicleNumber}</Text>
          <Text style={styles.vehicleType}>{vehicleType}</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: statusStyle.background },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: statusStyle.text }]}
          />
          <Text style={[styles.statusText, { color: statusStyle.text }]}>
            {status}
          </Text>
        </View>
      </View>

      <Text style={styles.vehicleName}>{vehicleName}</Text>

      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Driver</Text>
        <Text style={styles.detailValue}>{driverName}</Text>
      </View>

      <View style={styles.fuelSection}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Fuel level</Text>
          <Text style={[styles.detailValue, { color: fuelColor(clampedFuel) }]}>
            {clampedFuel}%
          </Text>
        </View>
        <View style={styles.fuelTrack}>
          <View
            style={[
              styles.fuelFill,
              {
                width: `${clampedFuel}%`,
                backgroundColor: fuelColor(clampedFuel),
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.updatedText}>
          {hasCoords
            ? `${lat.toFixed(4)}, ${lng.toFixed(4)}`
            : 'Location unavailable'}
        </Text>
        <Text style={styles.updatedText}>
          Updated {formatLastUpdated(lastUpdated)}
        </Text>
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  identity: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  vehicleNumber: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 0.4,
  },
  vehicleType: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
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
  vehicleName: {
    fontSize: fontSizes.lg,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  detailLabel: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
  },
  detailValue: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
  fuelSection: {
    marginTop: spacing.sm,
  },
  fuelTrack: {
    height: 6,
    borderRadius: borderRadius.round,
    backgroundColor: colors.surface,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  fuelFill: {
    height: '100%',
    borderRadius: borderRadius.round,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  updatedText: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
  },
});
