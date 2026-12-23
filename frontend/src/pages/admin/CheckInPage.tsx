import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  IdCard,
  ScanLine,
  Search,
  UserCheck,
} from 'lucide-react';
import { getAllStudents } from '../../api/admin';
import { checkInStudent } from '../../api/attendance';
import { ApiError } from '../../api/client';
import { getAllSchedules } from '../../api/schedules';
import type { AttendanceRecord, ScheduleRecord, StudentListItem } from '../../types';
import {
  evaluateLiveWindow,
  formatDisplayTime,
} from '../../utils/time';
import { isValidStudentIdFormat } from '../../utils/validation';
import { useToast } from '../../context/ToastContext';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { WindowTimelineBar } from '../../components/ui/WindowTimelineBar';

interface SessionLogItem {
  record: AttendanceRecord;
  studentName?: string;
}

export function CheckInPage() {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [students, setStudents] = useState<StudentListItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [studentIdInput, setStudentIdInput] = useState('');
  const [pickerSearch, setPickerSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<{ message: string; record: AttendanceRecord; studentName?: string } | null>(null);
  const [sessionLog, setSessionLog] = useState<SessionLogItem[]>([]);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const [sRes, scRes] = await Promise.all([getAllStudents(), getAllSchedules()]);
      setStudents(sRes.list || []);
      setSchedules(scRes.data || []);
    } catch {
      // Non-fatal: manual check-in by ID still works
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const scheduleMap = useMemo(() => {
    const map = new Map<string, ScheduleRecord>();
    for (const sc of schedules) map.set(sc.className, sc);
    return map;
  }, [schedules]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.studentId === studentIdInput.trim()) || null,
    [students, studentIdInput],
  );

  const selectedSchedule = selectedStudent
    ? scheduleMap.get(selectedStudent.className) ?? null
    : null;

  const selectedLiveWindow = selectedSchedule
    ? evaluateLiveWindow(selectedSchedule, now)
    : null;

  const filteredStudents = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return students.slice(0, 18);
    return students
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q),
      )
      .slice(0, 30);
  }, [students, pickerSearch]);

  const performCheckIn = async (idToCheckIn: string) => {
    const trimmed = idToCheckIn.trim();
    setValidationError(null);
    setLastError(null);
    setLastSuccess(null);

    if (!trimmed) {
      setValidationError('Please enter or select a Student ID.');
      return;
    }

    if (!isValidStudentIdFormat(trimmed)) {
      setValidationError('Invalid Student ID format. Expected format: መርሐ/0001/19');
      return;
    }

    setSubmitting(true);
    try {
      const res = await checkInStudent(trimmed);
      const studentName = students.find((s) => s.studentId === trimmed)?.fullName;
      setLastSuccess({
        message: res.message,
        record: res.data,
        studentName,
      });
      setSessionLog((prev) => [{ record: res.data, studentName }, ...prev]);
      toast.success('Check-in recorded', res.message);
      setStudentIdInput('');
      inputRef.current?.focus();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Check-in failed.';
      setLastError(msg);
      toast.error('Check-in failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performCheckIn(studentIdInput);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Live Check-In Console
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Scan/type a Student ID or pick a student below. Status (Present / Late) is calculated
          automatically from today&apos;s EAT schedule window.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Check-In Form + Live Window Preview + Session Log */}
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader
              title="Record Student Check-In"
              description="Format: መርሐ/XXXX/YY (Ethiopian calendar year)"
            />
            <div className="p-5 space-y-4">
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <Input
                    ref={inputRef}
                    label="Student ID"
                    placeholder="መርሐ/0001/19"
                    value={studentIdInput}
                    onChange={(e) => {
                      setStudentIdInput(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    error={validationError || undefined}
                    leftIcon={<IdCard className="h-4 w-4" />}
                    className="font-mono"
                    autoFocus
                  />
                </div>
                <div className="sm:pt-[26px]">
                  <Button
                    type="submit"
                    loading={submitting}
                    icon={<ScanLine className="h-4 w-4" />}
                    className="w-full sm:w-auto"
                  >
                    Check In
                  </Button>
                </div>
              </form>

              {/* Live preview for selected student */}
              {selectedStudent && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {selectedStudent.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{selectedStudent.studentId}</span> •{' '}
                        {selectedStudent.className}
                      </p>
                    </div>
                    {selectedLiveWindow ? (
                      <LiveWindowBadge live={selectedLiveWindow} />
                    ) : (
                      <Badge tone="rose">No schedule</Badge>
                    )}
                  </div>

                  {selectedLiveWindow && 'window' in selectedLiveWindow && (
                    <div>
                      <p className="text-xs text-slate-600">
                        {selectedLiveWindow.source === 'override' && (
                          <span className="mr-1.5 font-semibold text-amber-700">
                            [Override: {selectedLiveWindow.title}]
                          </span>
                        )}
                        {selectedLiveWindow.label}
                      </p>
                      <WindowTimelineBar
                        startTime={selectedLiveWindow.window.startTime}
                        lateThreshold={selectedLiveWindow.window.lateThreshold}
                        endTime={selectedLiveWindow.window.endTime}
                      />
                    </div>
                  )}
                </div>
              )}

              {lastError && (
                <Alert variant="error" title="Check-in rejected" description={lastError} />
              )}

              {lastSuccess && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-emerald-900">
                        {lastSuccess.studentName || lastSuccess.record.studentId} checked in
                      </p>
                      <p className="text-xs text-emerald-800">{lastSuccess.message}</p>
                    </div>
                  </div>
                  <StatusBadge status={lastSuccess.record.status} />
                </div>
              )}
            </div>
          </Card>

          {/* Session Check-In Log */}
          <Card>
            <CardHeader
              title={`This Session (${sessionLog.length})`}
              description="Students checked in since opening this page"
            />
            {sessionLog.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                <UserCheck className="h-7 w-7 text-slate-300" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-600">No check-ins recorded yet</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Checked-in students will appear here in real time.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {sessionLog.map((item) => (
                  <li
                    key={item.record._id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.studentName || item.record.studentId}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono">{item.record.studentId}</span>
                        <span>•</span>
                        <span>{item.record.className}</span>
                        <span>•</span>
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{formatDisplayTime(item.record.checkInTime)}</span>
                      </p>
                    </div>
                    <StatusBadge status={item.record.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Right: Quick Student Picker */}
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader
            title="Quick Student Picker"
            description="Click any student to prefill or check in instantly"
          />
          <div className="border-b border-slate-100 p-4">
            <Input
              placeholder="Search name, ID, or class..."
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search students"
            />
          </div>

          <div className="scrollbar-thin max-h-[480px] flex-1 overflow-y-auto">
            {loadingMeta ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">Loading students...</p>
            ) : filteredStudents.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">
                {students.length === 0
                  ? 'No students enrolled yet.'
                  : 'No students match your search.'}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredStudents.map((s) => {
                  const sc = scheduleMap.get(s.className);
                  const live = sc ? evaluateLiveWindow(sc, now) : null;
                  const canCheckInNow = live?.state === 'open' || live?.state === 'late';
                  const isSelected = studentIdInput.trim() === s.studentId;

                  return (
                    <li
                      key={s.studentId}
                      className={`flex items-center justify-between gap-2 px-4 py-3 transition ${
                        isSelected ? 'bg-brand-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStudentIdInput(s.studentId);
                          setValidationError(null);
                          setLastError(null);
                        }}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {s.fullName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          <span className="font-mono">{s.studentId}</span> • {s.className}
                        </p>
                      </button>

                      <Button
                        size="sm"
                        variant={canCheckInNow ? 'primary' : 'outline'}
                        onClick={() => {
                          setStudentIdInput(s.studentId);
                          performCheckIn(s.studentId);
                        }}
                        disabled={submitting}
                      >
                        Check In
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
