import theme from '../theme/theme';

const { colors } = theme;

export const STATUS_COLORS = {
  Moving: {
    text: colors.success,
    background: colors.successBackground,
  },
  Idle: {
    text: colors.warning,
    background: colors.warningBackground,
  },
  Parked: {
    text: colors.primaryLight,
    background: 'rgba(37, 99, 235, 0.16)',
  },
  'Under Maintenance': {
    text: colors.danger,
    background: colors.dangerBackground,
  },
};

export const DEFAULT_STATUS_COLOR = {
  text: colors.mutedText,
  background: colors.surface,
};

export default STATUS_COLORS;
