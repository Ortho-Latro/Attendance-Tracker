import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { getStudentAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import { getScheduleByClass } from '../../api/schedules';
import { useAuth } from '../../context/AuthContext';
import type { AttendanceRecord, ScheduleRecord } from '../../types';
import { DAY_SHORT_MAP } from '../../utils/constants';
import {
  evaluateLiveWindow,
  formatDisplayDate,
  formatDisplayTime,
} from '../../utils/time';
import { AttendanceStatusChart } from '../../components/attendance/AttendanceStatusChart';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { CopyButton } from '../../components/ui/CopyButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCardSkeleton } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { WindowTimelineBar } from '../../components/ui/WindowTimelineBar';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [schedule, setSchedule] = useState<ScheduleRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const attRes = await getStudentAttendance(user.studentId);
      setRecords(attRes.data || []);

      if (user.className) {
        getScheduleByClass(user.className)
          .then((res) => setSchedule(res.data))
          .catch(() => setSchedule(null));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const counts = { present: 0, late: 0, absent: 0, excused: 0 };
    for (const r of records) {
      if (r.status in counts) counts[r.status]++;
    }
    const total = records.length;
    const rate = total > 0 ? Math.round(((counts.present + counts.late) / total) * 100) : 0;
    return { ...counts, total, rate };
  }, [records]);

  const live = schedule ? evaluateLiveWindow(schedule, now) : null;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-teal-600 p-6 text-white shadow-lg shadow-brand-900/15 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-100/90">
              Student Dashboard
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome, {user?.fullName}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-teal-50">
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-mono text-xs font-semibold ring-1 ring-white/20">
                {user?.studentId}
                {user?.studentId && (
                  <CopyButton
                    value={user.studentId}
                    label="Copy ID"
                    className="text-white hover:bg-white/20 hover:text-white"
                  />
                )}
              </span>
              {user?.className && (
                <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold ring-1 ring-white/20">
                  {user.className}
                </span>
              )}
            </div>
          </div>

          <Button
            variant="outline"
            onClick={loadData}
            icon={<RefreshCw className="h-4 w-4" />}
            className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40"
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load attendance"
          description={error}
          action={<Button size="sm" variant="outline" onClick={loadData}>Retry</Button>}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Attendance Rate"
              value={`${stats.rate}%`}
              helper={`${stats.total} session(s) logged`}
              icon={<ClipboardCheck className="h-5 w-5" />}
              tone="brand"
            />
            <StatCard
              label="Present"
              value={stats.present}
              helper="On-time check-ins"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Late"
              value={stats.late}
              helper="After late threshold"
              icon={<Clock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Absent / Excused"
              value={`${stats.absent} / ${stats.excused}`}
              helper="Absent vs. excused"
              icon={<CalendarClock className="h-5 w-5" />}
              tone="slate"
            />
          </>
        )}
      </div>

      {/* My Class Schedule Live Card */}
      <Card>
        <CardHeader
          title={`My Class Schedule${user?.className ? ` — ${user.className}` : ''}`}
          description="Live status evaluated in Africa/Addis_Ababa (EAT)"
          action={
            <div className="flex items-center gap-3">
              {live && <LiveWindowBadge live={live} />}
              <Link
                to="/student/schedules"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                All Schedules <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          }
        />
        <div className="p-5">
          {!schedule ? (
            <p className="text-sm text-slate-500">
              No active schedule found for your class yet. Check back with your administrator.
            </p>
          ) : (
            <div className="space-y-4">
              {live && 'window' in live && (
                <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-800">
                    Today&apos;s Active Window{' '}
                    {live.source === 'override' && `(${live.title || 'Override'})`}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{live.label}</p>
                  <WindowTimelineBar
                    startTime={live.window.startTime}
                    lateThreshold={live.window.lateThreshold}
                    endTime={live.window.endTime}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {schedule.regularSchedule.map((win, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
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
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Chart + Recent History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Attendance Breakdown" description="Your overall summary" />
          <div className="p-5">
            <AttendanceStatusChart records={records} />
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Recent Attendance"
            description="Your latest recorded sessions"
            action={
              <Link
                to="/student/attendance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                Full history <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {records.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-6 w-6" />}
              title="No attendance records yet"
              description="Once you check in for class, your records will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Check-In Time</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.slice(0, 6).map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {formatDisplayDate(rec.date)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDisplayTime(rec.checkInTime)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{rec.className}</td>
                      <td className="px-5 py-3.5 text-right">
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
