/**
 * Timezone-safe date helpers.
 *
 * Durations are always computed from epoch milliseconds (UTC-based), never by
 * subtracting local wall-clock date components, so DST transitions and device
 * timezone differences cannot skew results. Display formatting intentionally
 * uses the device locale/timezone.
 */

export function toDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number' || typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function isValidDate(value) {
  return toDate(value) !== null;
}

export function toEpoch(value) {
  const date = toDate(value);
  return date ? date.getTime() : null;
}

export function formatDate(value, options) {
  const date = toDate(value);
  if (!date) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

export function formatTime(value) {
  const date = toDate(value);
  if (!date) return 'Unknown';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return 'Unknown';
  return `${formatDate(date)}, ${formatTime(date)}`;
}

/** Formats a duration given in minutes into a compact readable string. */
export function formatDuration(minutes) {
  const safe = Math.max(0, Math.round(Number(minutes) || 0));
  if (safe === 0) return '0m';
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Returns duration between two timestamps in minutes (0 if invalid/reversed). */
export function calculateDurationMinutes(startTime, endTime) {
  const start = toEpoch(startTime);
  const end = toEpoch(endTime);
  if (start === null || end === null || end <= start) return 0;
  return Math.round(((end - start) / 60000) * 10) / 10;
}

export function daysBetween(from, to = new Date()) {
  const start = toEpoch(from);
  const end = toEpoch(to);
  if (start === null || end === null) return null;
  return Math.ceil((end - start) / 86400000);
}

export function addDays(date, days) {
  const base = toDate(date) || new Date();
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

export function getPeriodRange(period, now = new Date()) {
  const end = toDate(now) || new Date();
  const start = new Date(end.getTime());

  if (period === 'Daily') {
    start.setHours(0, 0, 0, 0);
  } else if (period === 'Weekly') {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'Monthly') {
    start.setMonth(start.getMonth() - 1);
    start.setHours(0, 0, 0, 0);
  } else {
    return null;
  }

  return { start, end };
}

export function isWithinPeriod(value, period, now = new Date()) {
  const range = getPeriodRange(period, now);
  if (!range) return true;
  const timestamp = toEpoch(value);
  if (timestamp === null) return false;
  return timestamp >= range.start.getTime() && timestamp <= range.end.getTime();
}
