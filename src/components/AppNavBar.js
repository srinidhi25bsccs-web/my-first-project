import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import theme from '../theme/theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

export const NAV_ITEMS = [
  { key: 'Dashboard', label: 'Dashboard', icon: '▦' },
  { key: 'Map', label: 'Map', icon: '◈' },
  { key: 'Trips', label: 'Trips', icon: '↗' },
  { key: 'Drivers', label: 'Drivers', icon: '◉' },
  { key: 'Fuel', label: 'Fuel & Service', icon: '⛽' },
];

export default function AppNavBar({ active = 'Dashboard', navigation }) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        accessibilityRole="tablist"
      >
        {NAV_ITEMS.map((item) => {
          const selected = item.key === active;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tab, selected && styles.tabActive]}
              onPress={() => navigation?.navigate(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.icon, selected && styles.iconActive]}>
                {item.icon}
              </Text>
              <Text style={[styles.label, selected && styles.labelActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.lg,
  },
  row: {
    paddingRight: spacing.xl,
  },
  tab: {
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
  tabActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.18)',
    borderColor: colors.primary,
  },
  icon: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    marginRight: spacing.xs,
  },
  iconActive: {
    color: colors.primaryLight,
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  labelActive: {
    color: colors.text,
    fontWeight: '700',
  },
});
