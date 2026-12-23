import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, RefreshCw, Sparkles } from 'lucide-react';
import { ApiError } from '../../api/client';
import { getAllSchedules } from '../../api/schedules';
import { useAuth } from '../../context/AuthContext';
import type { ScheduleRecord } from '../../types';
import { DAY_SHORT_MAP } from '../../utils/constants';
import { evaluateLiveWindow, formatDisplayDate } from '../../utils/time';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { WindowTimelineBar } from '../../components/ui/WindowTimelineBar';

export function StudentSchedulesPage() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [tab, setTab] = useState<'mine' | 'all'>('mine');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAllSchedules();
      setSchedules(res.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load class schedules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sortedSchedules = useMemo(() => {
    const myClass = user?.className?.trim().toLowerCase();
    const list =
      tab === 'mine' && myClass
        ? schedules.filter((s) => s.className.trim().toLowerCase() === myClass)
        : schedules;

    return [...list].sort((a, b) => {
      const aIsMine = a.className.trim().toLowerCase() === myClass ? -1 : 0;
      const bIsMine = b.className.trim().toLowerCase() === myClass ? -1 : 0;
      if (aIsMine !== bIsMine) return aIsMine - bIsMine;
      return a.className.localeCompare(b.className);
    });
  }, [schedules, tab, user?.className]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Class Schedules
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Weekly timings and active temporary overrides in Africa/Addis_Ababa time (EAT).
          </p>
        </div>

        <Button variant="outline" onClick={loadData} icon={<RefreshCw className="h-4 w-4" />}>
          Refresh
        </Button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('mine')}
          className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
            tab === 'mine'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          My Class{user?.className ? ` (${user.className})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
            tab === 'all'
              ? 'bg-brand-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Classes ({schedules.length})
        </button>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load schedules"
          description={error}
          action={<Button size="sm" variant="outline" onClick={loadData}>Retry</Button>}
        />
      )}

      {loading ? (
        <Card>
          <Spinner label="Loading class schedules..." />
        </Card>
      ) : sortedSchedules.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title={
              tab === 'mine'
                ? 'No schedule found for your class'
                : 'No class schedules available'
            }
            description={
              tab === 'mine'
                ? 'Switch to "All Classes" or contact your administrator.'
                : 'Schedules will appear here once configured by an administrator.'
            }
            action={
              tab === 'mine' && schedules.length > 0 ? (
                <Button variant="outline" onClick={() => setTab('all')}>
                  Browse All Classes
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {sortedSchedules.map((schedule) => {
            const live = evaluateLiveWindow(schedule, now);
            const isMine =
              Boolean(user?.className) &&
              schedule.className.trim().toLowerCase() === user?.className?.trim().toLowerCase();

            return (
              <Card
                key={schedule._id}
                className={isMine ? 'ring-2 ring-brand-500/30 border-brand-200' : ''}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {schedule.className}
                      </h2>
                      {isMine && <Badge tone="brand">My Class</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{live.label}</p>
                  </div>
                  <LiveWindowBadge live={live} />
                </div>

                <div className="space-y-4 p-5">
                  <div className="space-y-3">
                    {schedule.regularSchedule.map((win, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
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

                  {schedule.temporaryOverrides.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Temporary Overrides
                      </p>
                      {schedule.temporaryOverrides.map((ov, idx) => (
                        <div
                          key={ov._id || idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {ov.title || 'Temporary Session'}
                            </p>
                            <p className="text-slate-600">
                              {formatDisplayDate(ov.startDate)} – {formatDisplayDate(ov.endDate)}
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-amber-900">
                            {ov.startTime} – {ov.endTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
