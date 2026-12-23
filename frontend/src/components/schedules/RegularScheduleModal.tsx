import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { ApiError } from '../../api/client';
import { createOrUpdateSchedule } from '../../api/schedules';
import type { ScheduleRecord, TimeWindow } from '../../types';
import { validateTimeWindow } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { DayPicker } from '../ui/DayPicker';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { WindowTimelineBar } from '../ui/WindowTimelineBar';

const DEFAULT_WINDOW: TimeWindow = {
  days: ['Monday', 'Wednesday', 'Friday'],
  startTime: '08:00',
  lateThreshold: '08:15',
  endTime: '09:30',
};

export function RegularScheduleModal({
  open,
  onClose,
  initialSchedule,
  classSuggestions = [],
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialSchedule: ScheduleRecord | null;
  classSuggestions?: string[];
  onSaved: (schedule: ScheduleRecord) => void;
}) {
  const isEditing = Boolean(initialSchedule);
  const [className, setClassName] = useState('');
  const [windows, setWindows] = useState<TimeWindow[]>([{ ...DEFAULT_WINDOW }]);
  const [classError, setClassError] = useState<string | undefined>();
  const [windowErrors, setWindowErrors] = useState<(string | null)[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialSchedule) {
        setClassName(initialSchedule.className);
        setWindows(
          initialSchedule.regularSchedule.length > 0
            ? initialSchedule.regularSchedule.map((w) => ({ ...w, days: [...w.days] }))
            : [{ ...DEFAULT_WINDOW }],
        );
      } else {
        setClassName('');
        setWindows([{ ...DEFAULT_WINDOW, days: [...DEFAULT_WINDOW.days] }]);
      }
      setClassError(undefined);
      setWindowErrors([]);
      setApiError(null);
    }
  }, [open, initialSchedule]);

  const updateWindow = (index: number, patch: Partial<TimeWindow>) => {
    setWindows((prev) =>
      prev.map((w, i) => (i === index ? { ...w, ...patch } : w)),
    );
    setWindowErrors((prev) => prev.map((e, i) => (i === index ? null : e)));
  };

  const addWindow = () => {
    setWindows((prev) => [
      ...prev,
      { days: [], startTime: '09:00', lateThreshold: '09:15', endTime: '10:30' },
    ]);
  };

  const removeWindow = (index: number) => {
    if (windows.length <= 1) return;
    setWindows((prev) => prev.filter((_, i) => i !== index));
    setWindowErrors((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    let valid = true;
    if (!className.trim()) {
      setClassError('Class name is required.');
      valid = false;
    } else {
      setClassError(undefined);
    }

    const wErrors = windows.map((w) => {
      const err = validateTimeWindow(w);
      if (err) valid = false;
      return err;
    });
    setWindowErrors(wErrors);

    if (!valid) return;

    setSubmitting(true);
    try {
      const res = await createOrUpdateSchedule({
        className: className.trim(),
        regularSchedule: windows,
      });
      onSaved(res.data);
      onClose();
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Failed to save schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title={isEditing ? `Edit Schedule — ${initialSchedule?.className}` : 'Create Regular Schedule'}
      description="Configure weekly attendance time windows. All times use Africa/Addis_Ababa (24-hour EAT)."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="regular-schedule-form"
            loading={submitting}
            icon={<Save className="h-4 w-4" />}
          >
            {isEditing ? 'Update Schedule' : 'Save Schedule'}
          </Button>
        </>
      }
    >
      <form id="regular-schedule-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {apiError && <Alert variant="error" title="Could not save schedule" description={apiError} />}

        <div>
          <Input
            label="Class Name"
            list="schedule-class-suggestions"
            placeholder="e.g. Grade 10A"
            value={className}
            onChange={(e) => {
              setClassName(e.target.value);
              if (classError) setClassError(undefined);
            }}
            error={classError}
            disabled={isEditing}
            hint={
              isEditing
                ? 'Class name cannot be renamed; saving replaces its regular time windows.'
                : 'Submitting an existing class name will update its regular schedule.'
            }
            required
          />
          <datalist id="schedule-class-suggestions">
            {classSuggestions.map((cls) => (
              <option key={cls} value={cls} />
            ))}
          </datalist>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Regular Time Windows ({windows.length})
            </h3>
            <Button size="sm" variant="outline" onClick={addWindow} icon={<Plus className="h-3.5 w-3.5" />}>
              Add Window
            </Button>
          </div>

          {windows.map((win, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Window #{idx + 1}
                </span>
                {windows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeWindow(idx)}
                    aria-label={`Remove window ${idx + 1}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              <DayPicker
                value={win.days}
                onChange={(days) => updateWindow(idx, { days })}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Start Time"
                  type="time"
                  value={win.startTime}
                  onChange={(e) => updateWindow(idx, { startTime: e.target.value })}
                  required
                />
                <Input
                  label="Late Threshold"
                  type="time"
                  value={win.lateThreshold}
                  onChange={(e) => updateWindow(idx, { lateThreshold: e.target.value })}
                  required
                />
                <Input
                  label="End Time"
                  type="time"
                  value={win.endTime}
                  onChange={(e) => updateWindow(idx, { endTime: e.target.value })}
                  required
                />
              </div>

              <WindowTimelineBar
                startTime={win.startTime}
                lateThreshold={win.lateThreshold}
                endTime={win.endTime}
              />

              {windowErrors[idx] && (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {windowErrors[idx]}
                </p>
              )}
            </div>
          ))}
        </div>
      </form>
    </Modal>
  );
}
