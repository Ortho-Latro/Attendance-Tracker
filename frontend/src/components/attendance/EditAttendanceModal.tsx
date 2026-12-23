import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { updateAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import type { AttendanceRecord, AttendanceStatus } from '../../types';
import { ATTENDANCE_STATUSES, STATUS_META } from '../../utils/constants';
import { formatDisplayDate, getRecordDateKey } from '../../utils/time';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function EditAttendanceModal({
  record,
  studentName,
  onClose,
  onUpdated,
}: {
  record: AttendanceRecord | null;
  studentName?: string;
  onClose: () => void;
  onUpdated: (updated: AttendanceRecord) => void;
}) {
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (record) {
      setStatus(record.status);
      setError(null);
    }
  }, [record]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;

    setError(null);
    setSubmitting(true);
    try {
      const dateKey = getRecordDateKey(record.date);
      const res = await updateAttendance(record.studentId, {
        date: dateKey,
        status,
        className: record.className,
      });
      onUpdated(res.data);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update attendance record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(record)}
      onClose={submitting ? () => undefined : onClose}
      title="Update Attendance Status"
      description={
        record
          ? `${studentName ? `${studentName} · ` : ''}${record.studentId} — ${formatDisplayDate(record.date)}`
          : undefined
      }
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-attendance-form"
            loading={submitting}
            icon={<Save className="h-4 w-4" />}
          >
            Save Status
          </Button>
        </>
      }
    >
      {record && (
        <form id="edit-attendance-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="error" title="Update failed" description={error} />}

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Class:</span> {record.className}
            <span className="mx-2 text-slate-300">•</span>
            <span className="font-semibold text-slate-900">Date:</span>{' '}
            {getRecordDateKey(record.date)}
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Select new status</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {ATTENDANCE_STATUSES.map((opt) => {
                const meta = STATUS_META[opt];
                const selected = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    aria-pressed={selected}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold transition ${
                      selected
                        ? `${meta.bg} ${meta.text} ${meta.border} ring-2 ring-brand-600/25`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
