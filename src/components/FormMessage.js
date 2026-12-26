import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import theme from '../theme/theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function FormMessage({ message, type = 'error', style }) {
  if (!message) return null;

  const isError = type === 'error';

  return (
    <View
      style={[
        styles.container,
        isError ? styles.error : styles.success,
        style,
      ]}
    >
      <Text style={[styles.text, isError ? styles.errorText : styles.successText]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  error: {
    backgroundColor: colors.dangerBackground,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  success: {
    backgroundColor: colors.successBackground,
    borderWidth: 1,
    borderColor: colors.success,
  },
  text: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
  },
  successText: {
    color: colors.success,
  },
});
