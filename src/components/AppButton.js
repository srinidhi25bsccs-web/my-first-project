import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import theme from '../theme/theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  textStyle,
  ...props
}) {
  const isSecondary = variant === 'secondary' || variant === 'outline';

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isSecondary ? styles.secondary : styles.primary,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      {...props}
    >
      <Text
        style={[
          styles.text,
          isSecondary ? styles.secondaryText : styles.primaryText,
          textStyle,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  primaryText: {
    color: colors.text,
  },
  secondaryText: {
    color: colors.secondaryLight,
    fontWeight: '600',
  },
});
