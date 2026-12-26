import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import theme from '../theme/theme';

const { colors, spacing, borderRadius, fontSizes } = theme;
const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: { color: colors.success, background: colors.successBackground, icon: '✓' },
  error: { color: colors.danger, background: colors.dangerBackground, icon: '!' },
  warning: { color: colors.warning, background: colors.warningBackground, icon: '!' },
  info: { color: colors.primaryLight, background: 'rgba(37, 99, 235, 0.16)', icon: 'i' },
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;
  const timer = useRef(null);
  const seq = useRef(0);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -16, duration: 180, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }, [opacity, translateY]);

  const showToast = useCallback(
    (message, type = 'info', duration = 2800) => {
      if (!message) return;
      if (timer.current) clearTimeout(timer.current);
      seq.current += 1;
      const id = seq.current;
      setToast({ id, message, type });
      opacity.setValue(0);
      translateY.setValue(-16);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
      timer.current = setTimeout(() => {
        if (seq.current === id) hide();
      }, duration);
    },
    [opacity, translateY, hide],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);
  const style = toast ? TOAST_STYLES[toast.type] || TOAST_STYLES.info : null;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <SafeAreaView
          pointerEvents="none"
          style={styles.overlay}
          edges={['top', 'left', 'right']}
        >
          <Animated.View
            style={[
              styles.toast,
              {
                opacity,
                transform: [{ translateY }],
                borderColor: style.color,
                backgroundColor: style.background,
              },
            ]}
            accessibilityRole="alert"
            accessibilityLabel={toast.message}
          >
            <View style={[styles.icon, { backgroundColor: style.color }]}>
              <Text style={styles.iconText}>{style.icon}</Text>
            </View>
            <Text style={styles.message} numberOfLines={3}>
              {toast.message}
            </Text>
          </Animated.View>
        </SafeAreaView>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 4 : 8,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  toast: {
    width: '90%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
    }),
  },
  icon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconText: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    color: colors.background,
  },
  message: {
    flex: 1,
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
});
