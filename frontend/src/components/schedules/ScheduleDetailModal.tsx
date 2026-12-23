import { useEffect, useState } from 'react';
import { CalendarClock, Clock, Sparkles } from 'lucide-react';
import { ApiError } from '../../api/client';
import { getScheduleByClass } from '../../api/schedules';
import type { ScheduleRecord } from '../../types';
import { DAY_SHORT_MAP } from '../../utils/constants';
import { evaluateLiveWindow, formatDisplayDate } from '../../utils/time';
import { Alert } from '../ui/Alert';
import { Badge, LiveWindowBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';
import { WindowTimelineBar } from '../ui/WindowTimelineBar';

export function ScheduleDetailModal({
  className,
  onClose,
}: {
  className: string | null;
  onClose: () => void;
}) {
  const [schedule, setSchedule] = useState<ScheduleRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!className) return;
    let active = true;
    setLoading(true);
    setError(null);
    setSchedule(null);

    getScheduleByClass(className)
      .then((res) => {
        if (active) setSchedule(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load class schedule.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [className]);

  const live = schedule ? evaluateLiveWindow(schedule) : null;

  return (
    <Modal
      open={Boolean(className)}
      onClose={onClose}
      title={className ? `Schedule Details — ${className}` : 'Schedule Details'}
      description="Live status and configured regular / temporary windows (EAT timezone)."
      size="lg"
      footer={<Button variant="outline" onClick={onClose}>Close</Button>}
    >
      {loading && <Spinner label="Loading schedule details..." />}
      {error && <Alert variant="error" title="Could not load schedule" description={error} />}
      {schedule && live && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <LiveWindowBadge live={live} />
              <span className="text-sm font-medium text-slate-700">{live.label}</span>
            </div>
            <Badge tone={schedule.isActive ? 'emerald' : 'slate'}>
              {schedule.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Clock className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Regular Schedule ({schedule.regularSchedule.length})
            </h3>
            <div className="space-y-3">
              {schedule.regularSchedule.map((win, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {win.days.map((d) => (
                        <Badge key={d} tone="brand">
                          {DAY_SHORT_MAP[d]}
                        </Badge>
                      ))}
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {win.startTime} – {win.endTime}
                    </span>
                  </div>
                  <WindowTimelineBar
                    startTime={win.startTime}
                    lateThreshold={win.lateThreshold}
                    endTime={win.endTime}
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
              Active Temporary Overrides ({schedule.temporaryOverrides.length})
            </h3>
            {schedule.temporaryOverrides.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-500">
                No active temporary overrides scheduled for this class.
              </p>
            ) : (
              <div className="space-y-3">
                {schedule.temporaryOverrides.map((ov, idx) => (
                  <div key={ov._id || idx} className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{ov.title || 'Temporary Session'}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                          <CalendarClock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          {formatDisplayDate(ov.startDate)} – {formatDisplayDate(ov.endDate)}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {ov.startTime} – {ov.endTime}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {ov.days.map((d) => (
                        <Badge key={d} tone="amber">
                          {DAY_SHORT_MAP[d]}
                        </Badge>
                      ))}
                    </div>
                    <WindowTimelineBar
                      startTime={ov.startTime}
                      lateThreshold={ov.lateThreshold}
                      endTime={ov.endTime}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
