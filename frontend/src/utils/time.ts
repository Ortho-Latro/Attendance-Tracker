import type { DayOfWeek, ScheduleRecord, TimeWindow, WindowLiveState } from '../types';
import { ETHIOPIA_TIMEZONE } from './constants.ts';

export function timeToMinutes(timeString: string): number {
  if (!timeString || typeof timeString !== 'string') return 0;
  const [hours, minutes] = timeString.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

export function getEthiopianDateParts(date: Date = new Date()): {
  hour: string;
  minute: string;
  second: string;
  weekday: DayOfWeek;
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ETHIOPIA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'long',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    hour: map.hour ?? '00',
    minute: map.minute ?? '00',
    second: map.second ?? '00',
    weekday: (map.weekday ?? 'Monday') as DayOfWeek,
  };
}

export function getEthiopianDateKey(date: Date | string = new Date()): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ETHIOPIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(parsed);

  const map = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Extracts a YYYY-MM-DD key from an ISO date stored by the backend
 * (which saves dates normalized to midnight UTC, e.g. 2026-12-19T00:00:00.000Z).
 */
export function getRecordDateKey(isoDate: string): string {
  if (!isoDate) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(isoDate)) {
    return isoDate.slice(0, 10);
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function getEthiopianYearTwoDigits(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ETHIOPIA_TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, Number(value)]),
  );

  const isAfterEnkutatash = values.month > 9 || (values.month === 9 && values.day >= 11);
  const ethYear = isAfterEnkutatash ? values.year - 7 : values.year - 8;
  return String(ethYear).slice(-2);
}

export function getCurrentTimeInMinutes(date: Date = new Date()): number {
  const { hour, minute } = getEthiopianDateParts(date);
  return Number(hour) * 60 + Number(minute);
}

export function formatEATClock(date: Date = new Date()): string {
  const { hour, minute, second } = getEthiopianDateParts(date);
  return `${hour}:${minute}:${second}`;
}

export function formatEATDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: ETHIOPIA_TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDisplayDate(isoDate: string): string {
  const key = getRecordDateKey(isoDate);
  if (!key) return '—';
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDisplayTime(isoDateTime: string): string {
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: ETHIOPIA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(parsed);
}

export function format24hTo12h(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24;
  const [h, m] = time24.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Mirrors backend `evaluateAttendanceWindow` + check-in time checks exactly
 * in Africa/Addis_Ababa timezone.
 */
export function evaluateLiveWindow(
  schedule: ScheduleRecord | null | undefined,
  now: Date = new Date(),
): WindowLiveState {
  if (!schedule || !schedule.isActive) {
    return { state: 'no-class', label: 'No active schedule' };
  }

  const currentDate = getEthiopianDateKey(now);
  const todayDayName = getEthiopianDateParts(now).weekday;

  let matchedWindow: TimeWindow | null = null;
  let source: 'regular' | 'override' = 'regular';
  let title: string | undefined;

  if (Array.isArray(schedule.temporaryOverrides)) {
    for (const override of schedule.temporaryOverrides) {
      const start = getEthiopianDateKey(override.startDate);
      const end = getEthiopianDateKey(override.endDate);
      if (currentDate >= start && currentDate <= end && override.days.includes(todayDayName)) {
        matchedWindow = {
          days: override.days,
          startTime: override.startTime,
          lateThreshold: override.lateThreshold,
          endTime: override.endTime,
        };
        source = 'override';
        title = override.title || 'Temporary Session';
        break;
      }
    }
  }

  if (!matchedWindow && Array.isArray(schedule.regularSchedule)) {
    for (const reg of schedule.regularSchedule) {
      if (reg.days.includes(todayDayName)) {
        matchedWindow = reg;
        source = 'regular';
        break;
      }
    }
  }

  if (!matchedWindow) {
    return { state: 'no-class', label: 'No class scheduled today' };
  }

  const currentMin = getCurrentTimeInMinutes(now);
  const startMin = timeToMinutes(matchedWindow.startTime);
  const lateMin = timeToMinutes(matchedWindow.lateThreshold);
  const endMin = timeToMinutes(matchedWindow.endTime);

  if (currentMin < startMin) {
    return {
      state: 'upcoming',
      label: `Opens at ${matchedWindow.startTime}`,
      window: matchedWindow,
      source,
      title,
    };
  }
  if (currentMin >= endMin) {
    return {
      state: 'closed',
      label: `Closed at ${matchedWindow.endTime}`,
      window: matchedWindow,
      source,
      title,
    };
  }
  if (currentMin <= lateMin) {
    return {
      state: 'open',
      label: `On-time until ${matchedWindow.lateThreshold}`,
      window: matchedWindow,
      source,
      title,
    };
  }
  return {
    state: 'late',
    label: `Late until ${matchedWindow.endTime}`,
    window: matchedWindow,
    source,
    title,
  };
}
