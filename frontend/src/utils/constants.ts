import type { AttendanceStatus, DayOfWeek } from '../types';

export const ETHIOPIA_TIMEZONE = 'Africa/Addis_Ababa';

export const STUDENT_ID_REGEX = /^መርሐ\/\d{4}\/\d{2}$/;
export const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const DAY_SHORT_MAP: Record<DayOfWeek, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'present',
  'late',
  'absent',
  'excused',
];

export const STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
    chart: string;
  }
> = {
  present: {
    label: 'Present',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    chart: '#10b981',
  },
  late: {
    label: 'Late',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    chart: '#f59e0b',
  },
  absent: {
    label: 'Absent',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    chart: '#f43f5e',
  },
  excused: {
    label: 'Excused',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    dot: 'bg-sky-500',
    chart: '#0ea5e9',
  },
};
