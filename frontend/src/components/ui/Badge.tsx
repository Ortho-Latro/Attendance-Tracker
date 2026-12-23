import React from 'react';
import type { AttendanceStatus, WindowLiveState } from '../../types';
import { STATUS_META } from '../../utils/constants';

export function StatusBadge({ status }: { status: AttendanceStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.present;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function LiveWindowBadge({ live }: { live: WindowLiveState }) {
  const map = {
    open: {
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500 animate-pulse',
      prefix: 'Open',
    },
    late: {
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500 animate-pulse',
      prefix: 'Late Window',
    },
    upcoming: {
      classes: 'bg-sky-50 text-sky-700 border-sky-200',
      dot: 'bg-sky-500',
      prefix: 'Upcoming',
    },
    closed: {
      classes: 'bg-slate-100 text-slate-600 border-slate-200',
      dot: 'bg-slate-400',
      prefix: 'Closed',
    },
    'no-class': {
      classes: 'bg-slate-50 text-slate-500 border-slate-200',
      dot: 'bg-slate-300',
      prefix: 'No Class',
    },
  }[live.state];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${map.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${map.dot}`} aria-hidden="true" />
      {map.prefix}
    </span>
  );
}

export function Badge({
  children,
  tone = 'slate',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'slate' | 'brand' | 'amber' | 'rose' | 'sky' | 'emerald';
  className?: string;
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    brand: 'bg-brand-50 text-brand-800 border-brand-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
