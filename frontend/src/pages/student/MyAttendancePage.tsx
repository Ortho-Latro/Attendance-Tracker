import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Download, RefreshCw } from 'lucide-react';
import { getStudentAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { AttendanceRecord, AttendanceStatus } from '../../types';
import { ATTENDANCE_STATUSES, STATUS_META } from '../../utils/constants';
import { downloadCsv } from '../../utils/csv';
import { formatDisplayDate, formatDisplayTime, getRecordDateKey } from '../../utils/time';
import { Alert } from '../../components/ui/Alert';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';

export function MyAttendancePage() {
  const { user } = useAuth();
  const toast = useToast();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getStudentAttendance(user.studentId);
      setRecords(res.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load your attendance.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      const key = getRecordDateKey(r.date);
      if (dateFrom && key < dateFrom) return false;
      if (dateTo && key > dateTo) return false;
      return true;
    });
  }, [records, statusFilter, dateFrom, dateTo]);

  const hasFilters = statusFilter !== 'all' || dateFrom !== '' || dateTo !== '';

  const handleExport = () => {
    downloadCsv(
      `my-attendance-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Check-In Time (EAT)', 'Class', 'Status'],
      filtered.map((r) => [
        getRecordDateKey(r.date),
        formatDisplayTime(r.checkInTime),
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
            My Attendance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Personal attendance history for{' '}
            <span className="font-mono font-semibold text-slate-700">{user?.studentId}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={filtered.length === 0}
            icon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
          <Button variant="outline" onClick={loadData} icon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load records"
          description={error}
          action={<Button size="sm" variant="outline" onClick={loadData}>Retry</Button>}
        />
      )}

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
          <Select
            label="Status"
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

          <Input
            label="From Date"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />

          <Input
            label="To Date"
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => setDateTo(e.target.value)}
          />

          {hasFilters && (
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <Spinner label="Loading your attendance..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title={records.length === 0 ? 'No attendance records yet' : 'No matching records'}
            description={
              records.length === 0
                ? 'Your check-in records will show up here once recorded.'
                : 'Try adjusting your status or date range filters.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Check-In Time (EAT)</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((rec) => (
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
            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-700">{records.length}</span> record(s)
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
