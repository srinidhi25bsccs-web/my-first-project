/**
 * Pure helper that groups vehicles into dashboard sections.
 * Empty sections are omitted, and each section carries a status colour + count.
 */

import { STATUS_COLORS } from './statusColors';
import theme from '../theme/theme';

const { colors } = theme;

export const VEHICLE_SECTION_ORDER = [
  'Moving',
  'Idle',
  'Parked',
  'Under Maintenance',
];

export const SECTION_META = {
  All: {
    title: 'All Vehicles',
    accent: colors.primaryLight,
    background: 'rgba(37, 99, 235, 0.16)',
  },
  Moving: {
    title: 'Moving Vehicles',
    accent: STATUS_COLORS.Moving.text,
    background: STATUS_COLORS.Moving.background,
  },
  Idle: {
    title: 'Idle Vehicles',
    accent: STATUS_COLORS.Idle.text,
    background: STATUS_COLORS.Idle.background,
  },
  Parked: {
    title: 'Parked Vehicles',
    accent: STATUS_COLORS.Parked.text,
    background: STATUS_COLORS.Parked.background,
  },
  'Under Maintenance': {
    title: 'Vehicles Under Maintenance',
    accent: STATUS_COLORS['Under Maintenance'].text,
    background: STATUS_COLORS['Under Maintenance'].background,
  },
  Other: {
    title: 'Other Vehicles',
    accent: colors.mutedText,
    background: colors.surface,
  },
};

/**
 * Returns SectionList-compatible sections.
 * @param {Array} vehicles
 * @param {Object} [options]
 * @param {boolean} [options.includeAll=false] prepends an "All Vehicles" section
 * @returns {Array<{ key, title, status, accent, background, count, data }>}
 */
export function groupVehicles(vehicles = [], { includeAll = false } = {}) {
  const list = Array.isArray(vehicles) ? vehicles : [];
  const sections = [];

  if (includeAll && list.length > 0) {
    const meta = SECTION_META.All;
    sections.push({
      key: 'All',
      title: meta.title,
      status: 'All',
      accent: meta.accent,
      background: meta.background,
      count: list.length,
      data: list,
    });
  }

  VEHICLE_SECTION_ORDER.forEach((status) => {
    const matches = list.filter((vehicle) => vehicle?.status === status);
    if (matches.length === 0) return;
    const meta = SECTION_META[status];
    sections.push({
      key: status,
      title: meta.title,
      status,
      accent: meta.accent,
      background: meta.background,
      count: matches.length,
      data: matches,
    });
  });

  const knownStatuses = new Set(VEHICLE_SECTION_ORDER);
  const other = list.filter(
    (vehicle) => !knownStatuses.has(vehicle?.status),
  );
  if (other.length > 0) {
    const meta = SECTION_META.Other;
    sections.push({
      key: 'Other',
      title: meta.title,
      status: 'Other',
      accent: meta.accent,
      background: meta.background,
      count: other.length,
      data: other,
    });
  }

  return sections;
}

export default groupVehicles;
