import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatEATClock, formatEATDate } from '../../utils/time';

export function ClockBadge({ showDate = true }: { showDate?: boolean }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
      title="Official time zone: Africa/Addis_Ababa (EAT, UTC+3)"
    >
      <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
      <span className="tabular-nums font-semibold text-slate-900">{formatEATClock(now)}</span>
      {showDate && (
        <span className="hidden text-slate-500 sm:inline">• {formatEATDate(now)}</span>
      )}
      <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-800">
        EAT
      </span>
    </div>
  );
}
