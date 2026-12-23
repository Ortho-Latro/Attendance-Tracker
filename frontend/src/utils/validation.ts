import type { TimeWindow } from '../types';
import { DATE_KEY_REGEX, STUDENT_ID_REGEX, TIME_24H_REGEX } from './constants.ts';
import { timeToMinutes } from './time.ts';

export function isValidStudentIdFormat(value: string): boolean {
  return STUDENT_ID_REGEX.test(value.trim());
}

export function validateTimeWindow(window: TimeWindow): string | null {
  if (!Array.isArray(window.days) || window.days.length === 0) {
    return 'Please select at least one day.';
  }

  if (
    !TIME_24H_REGEX.test(window.startTime) ||
    !TIME_24H_REGEX.test(window.lateThreshold) ||
    !TIME_24H_REGEX.test(window.endTime)
  ) {
    return 'Times must use 24-hour HH:MM format (e.g. 08:30).';
  }

  const start = timeToMinutes(window.startTime);
  const late = timeToMinutes(window.lateThreshold);
  const end = timeToMinutes(window.endTime);

  if (!(start <= late && late <= end && start < end)) {
    return 'Time order must satisfy Start <= Late Threshold <= End (and Start < End).';
  }

  return null;
}

export function validateDateRange(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) {
    return 'Start date and end date are required.';
  }
  if (!DATE_KEY_REGEX.test(startDate) || !DATE_KEY_REGEX.test(endDate)) {
    return 'Dates must use YYYY-MM-DD format.';
  }
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Please provide valid calendar dates.';
  }
  if (start > end) {
    return 'End date cannot be earlier than start date.';
  }
  return null;
}

export function generateTempPassword(length = 10): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = upper + lower + digits;

  const chars = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    digits[Math.floor(Math.random() * digits.length)],
  ];
  for (let i = chars.length; i < length; i++) {
    chars.push(all[Math.floor(Math.random() * all.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
