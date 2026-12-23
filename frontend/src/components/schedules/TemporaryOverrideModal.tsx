import React, { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { ApiError } from '../../api/client';
import { addTemporaryOverride } from '../../api/schedules';
import type { DayOfWeek, ScheduleRecord } from '../../types';
import { getEthiopianDateKey } from '../../utils/time';
import { validateDateRange, validateTimeWindow } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { DayPicker } from '../ui/DayPicker';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { WindowTimelineBar } from '../ui/WindowTimelineBar';

export function TemporaryOverrideModal({
  open,
  onClose,
  schedules,
  defaultClassName,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  schedules: ScheduleRecord[];
  defaultClassName?: string;
  onSaved: (schedule: ScheduleRecord) => void;
}) {
  const [className, setClassName] = useState('');
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [days, setDays] = useState<DayOfWeek[]>(['Saturday']);
  const [startTime, setStartTime] = useState('09:00');
  const [lateThreshold, setLateThreshold] = useState('09:15');
  const [endTime, setEndTime] = useState('11:00');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const today = getEthiopianDateKey();
      setClassName(defaultClassName || schedules[0]?.className || '');
      setTitle('');
      setStartDate(today);
      setEndDate(today);
      setDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
      setStartTime('09:00');
      setLateThreshold('09:15');
      setEndTime('11:00');
      setFormError(null);
    }
  }, [open, defaultClassName, schedules]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!className.trim()) {
      setFormError('Please select a class with an existing regular schedule.');
      return;
    }

    const dateErr = validateDateRange(startDate, endDate);
    if (dateErr) {
      setFormError(dateErr);
      return;
    }

    const winErr = validateTimeWindow({ days, startTime, lateThreshold, endTime });
    if (winErr) {
      setFormError(winErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await addTemporaryOverride({
        className: className.trim(),
        title: title.trim() || undefined,
        startDate,
        endDate,
        days,
        startTime,
        lateThreshold,
        endTime,
      });
      onSaved(res.data);
      onClose();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to add temporary override.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title="Add Temporary Schedule Override"
      description="Overrides take priority over the regular schedule during the specified date range."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="override-schedule-form"
            loading={submitting}
            disabled={schedules.length === 0}
            icon={<CalendarPlus className="h-4 w-4" />}
          >
            Add Override
          </Button>
        </>
      }
    >
      <form id="override-schedule-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <Alert variant="error" title="Validation error" description={formError} />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Target Class"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            required
          >
            {schedules.length === 0 && <option value="">No regular schedules yet</option>}
            {schedules.map((s) => (
              <option key={s._id} value={s.className}>
                {s.className}
              </option>
            ))}
          </Select>

          <Input
            label="Session Title"
            placeholder="e.g. Exam Review Session"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            hint="Optional — defaults to 'Temporary Session'."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
          <Input
            label="End Date"
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </div>

        <DayPicker value={days} onChange={setDays} label="Active Days Within Range" />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Start Time"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
          <Input
            label="Late Threshold"
            type="time"
            value={lateThreshold}
            onChange={(e) => setLateThreshold(e.target.value)}
            required
          />
          <Input
            label="End Time"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>

        <WindowTimelineBar
          startTime={startTime}
          lateThreshold={lateThreshold}
          endTime={endTime}
        />
      </form>
    </Modal>
  );
}
