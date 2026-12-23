import { useEffect, useState } from 'react';
import { deleteAttendance } from '../../api/attendance';
import { ApiError } from '../../api/client';
import type { AttendanceRecord } from '../../types';
import { formatDisplayDate, getRecordDateKey } from '../../utils/time';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export function DeleteAttendanceDialog({
  record,
  studentName,
  onClose,
  onDeleted,
}: {
  record: AttendanceRecord | null;
  studentName?: string;
  onClose: () => void;
  onDeleted: (record: AttendanceRecord) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (record) setError(null);
  }, [record]);

  const handleConfirm = async () => {
    if (!record) return;
    setLoading(true);
    setError(null);
    try {
      const dateKey = getRecordDateKey(record.date);
      await deleteAttendance(record.studentId, dateKey, record.className);
      onDeleted(record);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to delete attendance record.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={Boolean(record)}
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Delete Attendance Record"
      description={
        record
          ? `Are you sure you want to permanently delete the attendance record for ${
              studentName ? `${studentName} (${record.studentId})` : record.studentId
            } on ${formatDisplayDate(record.date)} (${record.className})?`
          : ''
      }
      confirmLabel="Delete Record"
      loading={loading}
      error={error}
    />
  );
}
