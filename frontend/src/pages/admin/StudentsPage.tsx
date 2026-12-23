import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { getAllStudents } from '../../api/admin';
import { ApiError } from '../../api/client';
import { getAllSchedules } from '../../api/schedules';
import type { StudentListItem } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { useToast } from '../../context/ToastContext';
import { CreateStudentModal } from '../../components/students/CreateStudentModal';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CopyButton } from '../../components/ui/CopyButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';

export function StudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [scheduleClasses, setScheduleClasses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'id' | 'class'>('newest');
  const [createOpen, setCreateOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, schedulesRes] = await Promise.all([
        getAllStudents(),
        getAllSchedules().catch(() => ({ data: [] })),
      ]);
      setStudents(studentsRes.list || []);
      setScheduleClasses((schedulesRes.data || []).map((s) => s.className));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(scheduleClasses);
    for (const s of students) {
      if (s.className) set.add(s.className);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students, scheduleClasses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = students.filter((s) => {
      if (classFilter !== 'all' && s.className !== classFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.fullName.localeCompare(b.fullName));
    } else if (sortBy === 'id') {
      list = [...list].sort((a, b) => a.studentId.localeCompare(b.studentId));
    } else if (sortBy === 'class') {
      list = [...list].sort((a, b) => a.className.localeCompare(b.className));
    }
    return list;
  }, [students, search, classFilter, sortBy]);

  const handleExportCsv = () => {
    downloadCsv(
      `students-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Student ID', 'Full Name', 'Class'],
      filtered.map((s) => [s.studentId, s.fullName, s.className]),
    );
    toast.success('CSV exported', `${filtered.length} student(s) downloaded.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Students
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Enroll students, copy auto-generated Ethiopian IDs, and inspect individual attendance.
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
          <Button
            variant="outline"
            onClick={loadData}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            icon={<UserPlus className="h-4 w-4" />}
          >
            Add Student
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load students"
          description={error}
          action={<Button size="sm" variant="outline" onClick={loadData}>Retry</Button>}
        />
      )}

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <Input
              placeholder="Search by full name, student ID, or class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search students"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="all">All Classes</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Sort students"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="newest">Sort: Newest first</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="id">Sort: Student ID</option>
              <option value="class">Sort: Class</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <Spinner label="Loading students..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={students.length === 0 ? 'No students enrolled yet' : 'No matching students'}
            description={
              students.length === 0
                ? 'Click "Add Student" to create your first student account.'
                : 'Try adjusting your search query or class filter.'
            }
            action={
              students.length === 0 ? (
                <Button onClick={() => setCreateOpen(true)} icon={<UserPlus className="h-4 w-4" />}>
                  Add Student
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setClassFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-4 py-3">Student ID</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((student) => (
                    <tr key={student.studentId} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/admin/students/${encodeURIComponent(student.studentId)}`}
                          className="font-semibold text-slate-900 hover:text-brand-700"
                        >
                          {student.fullName}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            {student.studentId}
                          </span>
                          <CopyButton value={student.studentId} label="Copy student ID" />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="brand">{student.className}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/students/${encodeURIComponent(student.studentId)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900 hover:underline"
                        >
                          View Profile
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-700">{students.length}</span> student(s)
            </div>
          </>
        )}
      </Card>

      <CreateStudentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        classSuggestions={classOptions}
        onCreated={(student) => {
          setStudents((prev) => [
            {
              fullName: student.fullName,
              studentId: student.studentId,
              className: student.className || '',
            },
            ...prev,
          ]);
          toast.success(
            'Student created',
            `${student.fullName} assigned ID ${student.studentId}`,
          );
        }}
      />
    </div>
  );
}
