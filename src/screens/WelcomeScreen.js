import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppButton from '../components/AppButton';
import theme from '../theme/theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

/**
 * Draws a stylised vehicle + GPS pin illustration using only core RN views,
 * so it renders identically on iOS, Android and web without extra packages.
 */
function FleetIllustration() {
  return (
    <View style={styles.illustrationCard}>
      <View style={styles.radarOuter}>
        <View style={styles.radarMiddle}>
          <View style={styles.radarInner} />
        </View>

        {/* Road / route line */}
        <View style={styles.routeLine} />

        {/* Side-view vehicle */}
        <View style={styles.car}>
          <View style={styles.carCabin}>
            <View style={styles.carWindowLeft} />
            <View style={styles.carWindowRight} />
          </View>
          <View style={styles.carBody}>
            <View style={styles.headlight} />
            <View style={styles.taillight} />
          </View>
          <View style={styles.wheelLeft} />
          <View style={styles.wheelRight} />
        </View>

        {/* GPS location pin */}
        <View style={styles.gpsPin}>
          <View style={styles.gpsPinTip} />
          <View style={styles.gpsPinHead}>
            <View style={styles.gpsPinDot} />
          </View>
        </View>
      </View>

      <View style={styles.liveBadge}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>GPS LIVE</Text>
      </View>
    </View>
  );
}

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <View style={styles.brandMarkDot} />
          </View>
          <Text style={styles.appName}>FleetPulse</Text>
        </View>
        <Text style={styles.tagline}>
          Smart Tracking. Better Fleet Management.
        </Text>
      </View>

      <View style={styles.illustrationWrap}>
        <FleetIllustration />
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Login"
          onPress={() => navigation.navigate('Login')}
        />

        <AppButton
          title="Register"
          variant="secondary"
          onPress={() => navigation.navigate('Register')}
          style={styles.registerButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  header: {
    marginTop: spacing.xxl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  brandMarkDot: {
    width: 14,
    height: 14,
    borderRadius: borderRadius.round,
    backgroundColor: colors.text,
  },
  appName: {
    fontSize: fontSizes.display,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginTop: spacing.sm,
    lineHeight: fontSizes.lg + 4,
  },
  illustrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationCard: {
    width: '100%',
    maxWidth: 360,
    height: 300,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarOuter: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarMiddle: {
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarInner: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
  },
  routeLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 130,
    height: 2,
    backgroundColor: 'rgba(20, 184, 166, 0.35)',
  },
  car: {
    width: 152,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carCabin: {
    width: 78,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    marginBottom: -4,
    zIndex: 1,
  },
  carWindowLeft: {
    width: 26,
    height: 16,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.background,
    opacity: 0.75,
  },
  carWindowRight: {
    width: 26,
    height: 16,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.background,
    opacity: 0.75,
  },
  carBody: {
    width: 148,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  headlight: {
    width: 10,
    height: 8,
    borderRadius: 2,
    backgroundColor: '#FDE68A',
  },
  taillight: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: colors.danger,
  },
  wheelLeft: {
    position: 'absolute',
    left: 22,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.background,
    borderWidth: 4,
    borderColor: '#475569',
  },
  wheelRight: {
    position: 'absolute',
    right: 22,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.background,
    borderWidth: 4,
    borderColor: '#475569',
  },
  gpsPin: {
    position: 'absolute',
    top: 26,
    right: 34,
    alignItems: 'center',
  },
  gpsPinHead: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsPinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.text,
  },
  gpsPinTip: {
    width: 14,
    height: 14,
    backgroundColor: colors.secondary,
    transform: [{ rotate: '45deg' }],
    marginBottom: -8,
  },
  liveBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
    backgroundColor: colors.successBackground,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  liveText: {
    fontSize: fontSizes.xs - 1,
    fontWeight: '700',
    color: colors.success,
    letterSpacing: 0.8,
  },
  actions: {
    marginBottom: spacing.lg,
  },
  registerButton: {
    marginTop: spacing.md,
  },
});
