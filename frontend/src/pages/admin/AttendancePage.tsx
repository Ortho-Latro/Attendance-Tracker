import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  Download,
  Pencil,
  RefreshCw,
  ScanLine,
  Search,
  Trash2,
} from 'lucide-react';
import { getAllStudents } from '../../api/admin';
import { fetchAllAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import type { AttendanceRecord, AttendanceStatus, StudentListItem } from '../../types';
import { ATTENDANCE_STATUSES, STATUS_META } from '../../utils/constants';
import { downloadCsv } from '../../utils/csv';
import { formatDisplayDate, formatDisplayTime, getRecordDateKey } from '../../utils/time';
import { useToast } from '../../context/ToastContext';
import { DeleteAttendanceDialog } from '../../components/attendance/DeleteAttendanceDialog';
import { EditAttendanceModal } from '../../components/attendance/EditAttendanceModal';
import { Alert } from '../../components/ui/Alert';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';

export function AttendancePage() {
  const toast = useToast();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<AttendanceRecord | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [attRes, stuRes] = await Promise.all([
        fetchAllAttendance(),
        getAllStudents().catch(() => ({ list: [] })),
      ]);
      setRecords(attRes.data || []);
      setStudents(stuRes.list || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load attendance records.');
    } finally {
      setLoading(false);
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

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.className) set.add(r.className);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (classFilter !== 'all' && r.className !== classFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      const dateKey = getRecordDateKey(r.date);
      if (dateFrom && dateKey < dateFrom) return false;
      if (dateTo && dateKey > dateTo) return false;
      if (!q) return true;
      const name = (studentNameMap.get(r.studentId) || '').toLowerCase();
      return (
        r.studentId.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        name.includes(q)
      );
    });
  }, [records, search, classFilter, statusFilter, dateFrom, dateTo, studentNameMap]);

  const statusCounts = useMemo(() => {
    const counts = { present: 0, late: 0, absent: 0, excused: 0 };
    for (const r of filtered) {
      if (r.status in counts) counts[r.status]++;
    }
    return counts;
  }, [filtered]);

  const hasFilters =
    search.trim() !== '' ||
    classFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  const clearFilters = () => {
    setSearch('');
    setClassFilter('all');
    setStatusFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleExportCsv = () => {
    downloadCsv(
      `attendance-records-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Check-In Time (EAT)', 'Student ID', 'Student Name', 'Class', 'Status'],
      filtered.map((r) => [
        getRecordDateKey(r.date),
        formatDisplayTime(r.checkInTime),
        r.studentId,
        studentNameMap.get(r.studentId) || '',
        r.className,
        r.status,
      ]),
    );
    toast.success('CSV exported', `${filtered.length} record(s) downloaded.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Attendance Records
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse, filter, export, update, or remove attendance entries across all classes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            icon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
          <Button variant="outline" onClick={loadData} icon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
          <Link to="/admin/check-in">
            <Button icon={<ScanLine className="h-4 w-4" />}>Check In</Button>
          </Link>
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

      {/* Status Quick Filter Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ATTENDANCE_STATUSES.map((st) => {
          const meta = STATUS_META[st];
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(active ? 'all' : st)}
              className={`flex cursor-pointer items-center justify-between rounded-2xl border bg-white px-4 py-3 text-left transition ${
                active
                  ? `${meta.border} ring-2 ring-brand-600/20`
                  : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{meta.label}</p>
                <p className="mt-0.5 font-display text-xl font-extrabold text-slate-900">
                  {statusCounts[st]}
                </p>
              </div>
              <span className={`h-3 w-3 rounded-full ${meta.dot}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <Card>
        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <Input
              placeholder="Search name, ID, or class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search attendance records"
            />
          </div>
          <div className="md:col-span-2">
            <Select
              aria-label="Filter by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="all">All Classes</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AttendanceStatus)}
            >
              <option value="all">All Statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Input
              type="date"
              aria-label="From date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              type="date"
              aria-label="To date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          {hasFilters && (
            <div className="md:col-span-12 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <Spinner label="Loading attendance records..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title={records.length === 0 ? 'No attendance records yet' : 'No matching records'}
            description={
              records.length === 0
                ? 'Start checking in students during an active class window.'
                : 'Try changing your search term, status, class, or date filters.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Link to="/admin/check-in">
                  <Button icon={<ScanLine className="h-4 w-4" />}>Open Live Check-In</Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date & Time</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((rec) => {
                    const name = studentNameMap.get(rec.studentId);
                    return (
                      <tr key={rec._id} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-900">
                            {formatDisplayDate(rec.date)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDisplayTime(rec.checkInTime)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/admin/students/${encodeURIComponent(rec.studentId)}`}
                            className="font-semibold text-slate-900 hover:text-brand-700"
                          >
                            {name || rec.studentId}
                          </Link>
                          {name && (
                            <p className="font-mono text-[11px] text-slate-500">{rec.studentId}</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{rec.className}</td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingRecord(rec)}
                              aria-label={`Edit attendance for ${rec.studentId} on ${getRecordDateKey(rec.date)}`}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-700"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingRecord(rec)}
                              aria-label={`Delete attendance for ${rec.studentId} on ${getRecordDateKey(rec.date)}`}
                              className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-700">{records.length}</span> record(s)
            </div>
          </>
        )}
      </Card>

      <EditAttendanceModal
        record={editingRecord}
        studentName={editingRecord ? studentNameMap.get(editingRecord.studentId) : undefined}
        onClose={() => setEditingRecord(null)}
        onUpdated={(updated) => {
          setRecords((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
          toast.success('Attendance updated', `Status changed to ${updated.status}.`);
        }}
      />

      <DeleteAttendanceDialog
        record={deletingRecord}
        studentName={deletingRecord ? studentNameMap.get(deletingRecord.studentId) : undefined}
        onClose={() => setDeletingRecord(null)}
        onDeleted={(deleted) => {
          setRecords((prev) => prev.filter((r) => r._id !== deleted._id));
          toast.success('Record deleted', 'Attendance record removed.');
        }}
      />
    </div>
  );
}
