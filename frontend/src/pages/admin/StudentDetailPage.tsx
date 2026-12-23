import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Pencil,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { getStudentById } from '../../api/admin';
import { checkInStudent, getStudentAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import { getScheduleByClass } from '../../api/schedules';
import type { AttendanceRecord, ScheduleRecord, StudentDetail } from '../../types';
import { DAY_SHORT_MAP } from '../../utils/constants';
import {
  evaluateLiveWindow,
  formatDisplayDate,
  formatDisplayTime,
} from '../../utils/time';
import { useToast } from '../../context/ToastContext';
import { DeleteAttendanceDialog } from '../../components/attendance/DeleteAttendanceDialog';
import { EditAttendanceModal } from '../../components/attendance/EditAttendanceModal';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { CopyButton } from '../../components/ui/CopyButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { WindowTimelineBar } from '../../components/ui/WindowTimelineBar';

export function StudentDetailPage() {
  const { studentId: rawParam } = useParams<{ studentId: string }>();
  const studentId = rawParam ? decodeURIComponent(rawParam) : '';
  const toast = useToast();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [schedule, setSchedule] = useState<ScheduleRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<AttendanceRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const [studentRes, attendanceRes] = await Promise.all([
        getStudentById(studentId),
        getStudentAttendance(studentId),
      ]);
      setStudent(studentRes.student);
      setRecords(attendanceRes.data || []);

      if (studentRes.student.className) {
        getScheduleByClass(studentRes.student.className)
          .then((res) => setSchedule(res.data))
          .catch(() => setSchedule(null));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load student details.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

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

  const handleQuickCheckIn = async () => {
    if (!student) return;
    setCheckingIn(true);
    try {
      const res = await checkInStudent(student.studentId);
      setRecords((prev) => [res.data, ...prev]);
      toast.success('Check-in recorded', res.message);
    } catch (err) {
      toast.error(
        'Check-in failed',
        err instanceof ApiError ? err.message : 'Could not check in student.',
      );
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) return <PageLoader message="Loading student profile..." />;

  if (error || !student) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Students
        </Link>
        <Alert
          variant="error"
          title="Could not load student"
          description={error || 'Student record not found.'}
          action={
            <Button size="sm" variant="outline" onClick={loadData}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  const live = schedule ? evaluateLiveWindow(schedule) : null;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/students"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Students
      </Link>

      {/* Profile Header Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {student.fullName}
              </h1>
              <Badge tone="brand">{student.className}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700">
                {student.studentId}
                <CopyButton value={student.studentId} label="Copy Student ID" />
              </span>
              {student.createdAt && (
                <span>• Enrolled {formatDisplayDate(student.createdAt)}</span>
              )}
            </div>
          </div>

          <Button
            onClick={handleQuickCheckIn}
            loading={checkingIn}
            icon={<ScanLine className="h-4 w-4" />}
          >
            Check In Now
          </Button>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Attendance Rate"
          value={`${stats.rate}%`}
          helper={`${stats.total} total session(s)`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          label="Present"
          value={stats.present}
          helper="Checked in on time"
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
      </div>

      {/* Assigned Class Schedule */}
      <Card>
        <CardHeader
          title={`Class Schedule — ${student.className}`}
          description="Live status based on Africa/Addis_Ababa time"
          action={live ? <LiveWindowBadge live={live} /> : <Badge tone="rose">No Schedule</Badge>}
        />
        <div className="p-5">
          {!schedule ? (
            <p className="text-sm text-slate-500">
              No schedule configured for <strong>{student.className}</strong>.{' '}
              <Link to="/admin/schedules" className="font-semibold text-brand-700 hover:underline">
                Create one in Schedules
              </Link>
              .
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {schedule.regularSchedule.map((win, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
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
          )}
        </div>
      </Card>

      {/* Attendance History */}
      <Card>
        <CardHeader
          title="Attendance History"
          description={`${records.length} record(s) found for ${student.studentId}`}
        />
        {records.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="No attendance records yet"
            description="Records will appear here once this student checks in."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Check-In Time</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {formatDisplayDate(rec.date)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{rec.className}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDisplayTime(rec.checkInTime)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingRecord(rec)}
                          aria-label={`Edit attendance on ${formatDisplayDate(rec.date)}`}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-700"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRecord(rec)}
                          aria-label={`Delete attendance on ${formatDisplayDate(rec.date)}`}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <EditAttendanceModal
        record={editingRecord}
        studentName={student.fullName}
        onClose={() => setEditingRecord(null)}
        onUpdated={(updated) => {
          setRecords((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
          toast.success('Attendance updated', `Marked as ${updated.status}.`);
        }}
      />

      <DeleteAttendanceDialog
        record={deletingRecord}
        studentName={student.fullName}
        onClose={() => setDeletingRecord(null)}
        onDeleted={(deleted) => {
          setRecords((prev) => prev.filter((r) => r._id !== deleted._id));
          toast.success('Record deleted', 'Attendance record removed.');
        }}
      />
    </div>
  );
}
