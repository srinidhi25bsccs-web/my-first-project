/**
 * Fleet management theme.
 *
 * Palette inspired by modern vehicles and road signage: asphalt charcoal
 * surfaces, headlight-white typography, cobalt telemetry blue, EV teal accents,
 * plus traffic-signal status colours (green / amber / brake-light red).
 */

export const colors = {
  // Surfaces
  background: '#0B1118', // asphalt midnight
  card: '#151E29', // graphite panel
  surface: '#1D2836', // elevated surface (inputs, chips, modals)
  border: '#2A3746', // subtle steel divider

  // Brand & accents
  primary: '#2563EB', // telemetry cobalt blue
  primaryLight: '#3B82F6',
  primaryDark: '#1D4ED8',
  secondary: '#14B8A6', // EV / efficiency teal
  secondaryLight: '#2DD4BF',
  secondaryDark: '#0D9488',

  // Typography
  text: '#F1F5F9', // headlight white
  mutedText: '#94A3B8', // brushed steel grey

  // Status signals
  success: '#22C55E', // clear route / active vehicle
  successBackground: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B', // service due / amber indicator
  warningBackground: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444', // brake light / critical alert
  dangerBackground: 'rgba(239, 68, 68, 0.14)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 999,
};

export const fontSizes = {
  xs: 11,
  sm: 13,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  display: 32,
};

const theme = {
  colors,
  spacing,
  borderRadius,
  fontSizes,
};

export default theme;
