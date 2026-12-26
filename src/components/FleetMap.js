import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { STATUS_COLORS } from './VehicleCard';
import theme from '../theme/theme';
import { FALLBACK_LOCATION } from '../utils/location';

const { colors, spacing, borderRadius, fontSizes } = theme;
const MAX_TRAIL_POINTS = 12;

const STATUS_LEGEND = [
  'Moving',
  'Idle',
  'Parked',
  'Under Maintenance',
];

function getCoordinates(vehicle) {
  const latitude = Number(vehicle?.latitude);
  const longitude = Number(
    vehicle?.longitude ?? vehicle?.longtitude,
  );
  return {
    latitude: Number.isFinite(latitude) ? latitude : FALLBACK_LOCATION.latitude,
    longitude: Number.isFinite(longitude)
      ? longitude
      : FALLBACK_LOCATION.longitude,
  };
}

function getBounds(points) {
  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);

  let minLat = Math.min(...latitudes);
  let maxLat = Math.max(...latitudes);
  let minLng = Math.min(...longitudes);
  let maxLng = Math.max(...longitudes);

  // Keep a minimum viewport so a single vehicle is not pinned to a corner.
  const latSpan = Math.max(maxLat - minLat, 0.045);
  const lngSpan = Math.max(maxLng - minLng, 0.055);
  const latPad = latSpan * 0.25;
  const lngPad = lngSpan * 0.25;
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;

  minLat = centerLat - latSpan / 2 - latPad;
  maxLat = centerLat + latSpan / 2 + latPad;
  minLng = centerLng - lngSpan / 2 - lngPad;
  maxLng = centerLng + lngSpan / 2 + lngPad;

  return { minLat, maxLat, minLng, maxLng };
}

function AnimatedVehicleMarker({
  vehicle,
  x,
  y,
  selected,
  onPress,
  hasMeasured,
}) {
  const translateX = useRef(new Animated.Value(x)).current;
  const translateY = useRef(new Animated.Value(y)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.55)).current;
  const isMoving = vehicle.status === 'Moving';
  const color = (STATUS_COLORS[vehicle.status] || {}).text || colors.mutedText;

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: x,
      duration: hasMeasured ? 700 : 0,
      useNativeDriver: true,
    }).start();
    Animated.timing(translateY, {
      toValue: y,
      duration: hasMeasured ? 700 : 0,
      useNativeDriver: true,
    }).start();
  }, [x, y, hasMeasured, translateX, translateY]);

  useEffect(() => {
    if (!isMoving) return undefined;
    pulseScale.setValue(1);
    pulseOpacity.setValue(0.55);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseScale, {
            toValue: 2.1,
            duration: 1100,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 1100,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0.55,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isMoving, pulseScale, pulseOpacity]);

  return (
    <Animated.View
      style={[
        styles.marker,
        {
          transform: [{ translateX }, { translateY }],
        },
      ]}
    >
      {isMoving ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulse,
            {
              backgroundColor: color,
              opacity: pulseOpacity,
              transform: [{ scale: pulseScale }],
            },
          ]}
        />
      ) : null}

      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.markerButton,
          { borderColor: color },
          selected && styles.markerButtonSelected,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${vehicle.vehicleNumber}, ${vehicle.status}`}
      >
        <View style={[styles.markerDot, { backgroundColor: color }]} />
      </TouchableOpacity>

      <View style={[styles.markerLabel, selected && styles.markerLabelSelected]}>
        <Text style={styles.markerLabelText} numberOfLines={1}>
          {vehicle.vehicleNumber}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function FleetMap({
  vehicles = [],
  liveLocation = FALLBACK_LOCATION,
  locationSource = 'simulated',
  selectedVehicleId = null,
  onSelectVehicle,
  height = 260,
  showLegend = true,
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [trails, setTrails] = useState({});
  const trailPoints = useRef({});

  const positions = useMemo(
    () => vehicles.map((vehicle) => ({ id: vehicle.id, ...getCoordinates(vehicle) })),
    [vehicles],
  );

  useEffect(() => {
    const next = { ...trailPoints.current };
    let changed = false;

    positions.forEach(({ id, latitude, longitude }) => {
      const history = next[id] ? [...next[id]] : [];
      const last = history[history.length - 1];
      if (
        !last ||
        Math.abs(last.latitude - latitude) > 0.00005 ||
        Math.abs(last.longitude - longitude) > 0.00005
      ) {
        history.push({ latitude, longitude });
        if (history.length > MAX_TRAIL_POINTS) history.shift();
        next[id] = history;
        changed = true;
      }
    });

    // Drop trails for deleted vehicles.
    const activeIds = new Set(positions.map((item) => item.id));
    Object.keys(next).forEach((id) => {
      if (!activeIds.has(id)) {
        delete next[id];
        changed = true;
      }
    });

    if (changed) {
      trailPoints.current = next;
      setTrails(next);
    }
  }, [positions]);

  const { bounds, project } = useMemo(() => {
    const allPoints = [
      ...positions,
      liveLocation,
      ...Object.values(trails).flat(),
    ];
    const result = getBounds(allPoints);
    const latRange = result.maxLat - result.minLat;
    const lngRange = result.maxLng - result.minLng;

    return {
      bounds: result,
      project: (point) => ({
        x: ((point.longitude - result.minLng) / lngRange) * 100,
        y: (1 - (point.latitude - result.minLat) / latRange) * 100,
      }),
    };
  }, [positions, trails, liveLocation]);

  const hasMeasured = size.width > 0 && size.height > 0;
  const toPixels = (percentX, percentY) => ({
    x: (percentX / 100) * (size.width || 320),
    y: (percentY / 100) * (size.height || height),
  });
  const devicePercent = project(liveLocation);
  const devicePixel = toPixels(devicePercent.x, devicePercent.y);

  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.map, { height }]}
        onLayout={(event) => setSize(event.nativeEvent.layout)}
      >
        {/* Stylised offline map backdrop: water, park and road grid. */}
        <View style={styles.water} pointerEvents="none" />
        <View style={styles.park} pointerEvents="none" />
        {[14, 36, 60, 84].map((left) => (
          <View
            key={`v-${left}`}
            pointerEvents="none"
            style={[styles.roadVertical, { left: `${left}%` }]}
          />
        ))}
        {[20, 48, 76].map((top) => (
          <View
            key={`h-${top}`}
            pointerEvents="none"
            style={[styles.roadHorizontal, { top: `${top}%` }]}
          />
        ))}

        <View style={styles.hud} pointerEvents="none">
          <View style={styles.hudDot} />
          <Text style={styles.hudText}>
            {locationSource === 'gps' ? 'LIVE GPS' : 'SIMULATED GPS'}
          </Text>
        </View>

        {/* Movement trails for vehicles with recent coordinate changes. */}
        {hasMeasured
          ? vehicles.flatMap((vehicle) => {
              const history = trails[vehicle.id] || [];
              const color =
                (STATUS_COLORS[vehicle.status] || {}).text || colors.mutedText;
              return history.slice(1).map((point, index) => {
                const from = toPixels(
                  project(history[index]).x,
                  project(history[index]).y,
                );
                const to = toPixels(project(point).x, project(point).y);
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const length = Math.sqrt(dx * dx + dy * dy);
                if (length < 1) return null;
                return (
                  <View
                    key={`${vehicle.id}-trail-${index}`}
                    pointerEvents="none"
                    style={[
                      styles.trail,
                      {
                        left: from.x + dx / 2,
                        top: from.y + dy / 2 - 1,
                        width: length,
                        backgroundColor: color,
                        transform: [
                          { rotate: `${Math.atan2(dy, dx)}rad` },
                        ],
                      },
                    ]}
                  />
                );
              });
            })
          : null}

        {/* Current device GPS position (or simulated device position). */}
        <View
          pointerEvents="none"
          style={[
            styles.deviceMarker,
            {
              left: hasMeasured ? devicePixel.x - 7 : `${devicePercent.x}%`,
              top: hasMeasured ? devicePixel.y - 7 : `${devicePercent.y}%`,
            },
          ]}
        >
          <View style={styles.deviceCore} />
          <Text style={styles.deviceLabel}>You</Text>
        </View>

        {vehicles.map((vehicle) => {
          const percent = project(getCoordinates(vehicle));
          const pixel = toPixels(percent.x, percent.y);
          return (
            <AnimatedVehicleMarker
              key={vehicle.id}
              vehicle={vehicle}
              x={hasMeasured ? pixel.x - 12 : (percent.x / 100) * 320 - 12}
              y={hasMeasured ? pixel.y - 12 : (percent.y / 100) * height - 12}
              selected={vehicle.id === selectedVehicleId}
              onPress={() => onSelectVehicle?.(vehicle)}
              hasMeasured={hasMeasured}
            />
          );
        })}

        <Text style={styles.mapCaption} pointerEvents="none">
          {bounds.minLat.toFixed(3)}° N, {bounds.minLng.toFixed(3)}° E
        </Text>
      </View>

      {showLegend ? (
        <View style={styles.legend}>
          {STATUS_LEGEND.map((status) => (
            <View key={status} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: (STATUS_COLORS[status] || {}).text },
                ]}
              />
              <Text style={styles.legendText}>
                {status === 'Under Maintenance' ? 'Maintenance' : status}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  map: {
    width: '100%',
    backgroundColor: '#101C27',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: { elevation: 3 },
    }),
  },
  water: {
    position: 'absolute',
    right: -60,
    bottom: -90,
    width: 210,
    height: 210,
    borderRadius: 110,
    backgroundColor: '#0B263B',
    borderWidth: 2,
    borderColor: '#154260',
    transform: [{ rotate: '-22deg' }],
  },
  park: {
    position: 'absolute',
    left: '6%',
    top: '10%',
    width: 72,
    height: 52,
    borderRadius: borderRadius.lg,
    backgroundColor: '#122C2A',
    borderWidth: 1,
    borderColor: '#1B3E3A',
  },
  roadVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#1E3142',
  },
  roadHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#1E3142',
  },
  hud: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
    backgroundColor: 'rgba(11, 17, 24, 0.85)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  hudDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  hudText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 0.6,
  },
  mapCaption: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.xs,
    fontSize: fontSizes.xs,
    color: colors.mutedText,
  },
  trail: {
    position: 'absolute',
    height: 2,
    borderRadius: 1,
    opacity: 0.35,
  },
  deviceMarker: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(37, 99, 235, 0.28)',
    borderWidth: 2,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceCore: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primaryLight,
  },
  deviceLabel: {
    position: 'absolute',
    top: 16,
    fontSize: fontSizes.xs,
    color: colors.primaryLight,
    fontWeight: '700',
  },
  marker: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  markerButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.card,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerButtonSelected: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
  },
  markerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  markerLabel: {
    position: 'absolute',
    top: 26,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(11, 17, 24, 0.88)',
  },
  markerLabelSelected: {
    backgroundColor: colors.primary,
  },
  markerLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  legendText: {
    fontSize: fontSizes.xs,
    color: colors.mutedText,
  },
});
