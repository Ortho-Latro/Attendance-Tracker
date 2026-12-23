import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  ScanLine,
  Users,
} from 'lucide-react';
import { getAllStudents } from '../../api/admin';
import { fetchAllAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import { getAllSchedules } from '../../api/schedules';
import type { AttendanceRecord, ScheduleRecord, StudentListItem } from '../../types';
import {
  evaluateLiveWindow,
  formatDisplayDate,
  formatDisplayTime,
  getEthiopianDateKey,
  getRecordDateKey,
} from '../../utils/time';
import { AttendanceStatusChart } from '../../components/attendance/AttendanceStatusChart';
import { AttendanceTrendChart } from '../../components/attendance/AttendanceTrendChart';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCardSkeleton } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';

export function AdminDashboardPage() {
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [studentsRes, attendanceRes, schedulesRes] = await Promise.all([
        getAllStudents(),
        fetchAllAttendance(),
        getAllSchedules(),
      ]);
      setStudents(studentsRes.list || []);
      setAttendance(attendanceRes.data || []);
      setSchedules(schedulesRes.data || []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load dashboard overview data.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const studentNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of students) map.set(s.studentId, s.fullName);
    return map;
  }, [students]);

  const todayKey = getEthiopianDateKey(now);

  const todayRecords = useMemo(
    () => attendance.filter((r) => getRecordDateKey(r.date) === todayKey),
    [attendance, todayKey],
  );

  const onTimeRate = useMemo(() => {
    if (attendance.length === 0) return 0;
    const presentCount = attendance.filter((r) => r.status === 'present').length;
    return Math.round((presentCount / attendance.length) * 100);
  }, [attendance]);

  const liveSchedules = useMemo(
    () =>
      schedules.map((schedule) => ({
        schedule,
        live: evaluateLiveWindow(schedule, now),
      })),
    [schedules, now],
  );

  const openClassesCount = liveSchedules.filter(
    (s) => s.live.state === 'open' || s.live.state === 'late',
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live overview of students, schedules, and attendance in Addis Ababa time (EAT).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => loadData(true)}
            loading={refreshing}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
          <Link to="/admin/check-in">
            <Button icon={<ScanLine className="h-4 w-4" />}>Live Check-In</Button>
          </Link>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load dashboard"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => loadData()}>
              Retry
            </Button>
          }
        />
      )}

      {/* KPI Grid */}
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              label="Total Students"
              value={students.length}
              helper="Enrolled user accounts"
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              tone="brand"
            />
            <StatCard
              label="Class Schedules"
              value={schedules.length}
              helper={`${openClassesCount} currently accepting check-ins`}
              icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
              tone="sky"
            />
            <StatCard
              label="Today's Check-Ins"
              value={todayRecords.length}
              helper={`Logged on ${todayKey}`}
              icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
              tone="emerald"
            />
            <StatCard
              label="On-Time Rate"
              value={`${onTimeRate}%`}
              helper={`Across ${attendance.length} total records`}
              icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
              tone="amber"
            />
          </>
        )}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Attendance Trend"
            description="Recent daily breakdown by status (last 14 active days)"
          />
          <div className="p-5">
            <AttendanceTrendChart records={attendance} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Status Distribution"
            description="All-time proportion of attendance records"
          />
          <div className="p-5">
            <AttendanceStatusChart records={attendance} />
          </div>
        </Card>
      </section>

      {/* Live Schedule Status + Recent Check-Ins */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Class Windows"
            description="Live status evaluated in EAT"
            action={
              <Link
                to="/admin/schedules"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                Manage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {liveSchedules.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-6 w-6" />}
              title="No schedules yet"
              description="Configure a class schedule to enable student check-ins."
              action={
                <Link to="/admin/schedules">
                  <Button size="sm">Create Schedule</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {liveSchedules.slice(0, 6).map(({ schedule, live }) => (
                <li
                  key={schedule._id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {schedule.className}
                      </p>
                      {'source' in live && live.source === 'override' && (
                        <Badge tone="amber">Override</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{live.label}</p>
                  </div>
                  <LiveWindowBadge live={live} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Recent Attendance Activity"
            description="Latest check-ins and updated attendance records"
            action={
              <Link
                to="/admin/attendance"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {attendance.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-6 w-6" />}
              title="No attendance records yet"
              description="Check in a student once a class window is open."
              action={
                <Link to="/admin/check-in">
                  <Button size="sm">Open Check-In</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Date & Time</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.slice(0, 7).map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <Link
                          to={`/admin/students/${encodeURIComponent(rec.studentId)}`}
                          className="font-semibold text-slate-900 hover:text-brand-700"
                        >
                          {studentNameMap.get(rec.studentId) || rec.studentId}
                        </Link>
                        {studentNameMap.has(rec.studentId) && (
                          <p className="font-mono text-[11px] text-slate-500">{rec.studentId}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{rec.className}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p className="font-medium text-slate-800">{formatDisplayDate(rec.date)}</p>
                        <p className="text-slate-500">{formatDisplayTime(rec.checkInTime)}</p>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
