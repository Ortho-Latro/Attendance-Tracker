import { timeToMinutes } from '../../utils/time';

export function WindowTimelineBar({
  startTime,
  lateThreshold,
  endTime,
}: {
  startTime: string;
  lateThreshold: string;
  endTime: string;
}) {
  const start = timeToMinutes(startTime);
  const late = timeToMinutes(lateThreshold);
  const end = timeToMinutes(endTime);
  const total = end - start;

  if (!startTime || !lateThreshold || !endTime || total <= 0 || late < start || late > end) {
    return null;
  }

  const onTimePct = Math.round(((late - start) / total) * 100);
  const latePct = 100 - onTimePct;

  return (
    <div className="mt-2" aria-label={`Check-in window from ${startTime} to ${endTime}, on-time until ${lateThreshold}`}>
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
        {onTimePct > 0 && (
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${onTimePct}%` }}
            title={`On-time: ${startTime} – ${lateThreshold}`}
          />
        )}
        {latePct > 0 && (
          <div
            className="bg-amber-400 transition-all"
            style={{ width: `${latePct}%` }}
            title={`Late: ${lateThreshold} – ${endTime}`}
          />
        )}
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
        <span>Start {startTime}</span>
        <span className="text-amber-700">Late after {lateThreshold}</span>
        <span>End {endTime}</span>
      </div>
    </div>
  );
}
