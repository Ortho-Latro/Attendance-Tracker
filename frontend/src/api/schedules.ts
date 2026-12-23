import type {
  AddTemporaryOverridePayload,
  DeleteScheduleResponse,
  SaveRegularSchedulePayload,
  ScheduleResponse,
  SchedulesListResponse,
} from '../types';
import { apiRequest } from './client';

export function createOrUpdateSchedule(
  payload: SaveRegularSchedulePayload,
): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>('/api/schedules', {
    method: 'POST',
    body: {
      className: payload.className.trim(),
      regularSchedule: payload.regularSchedule,
    },
  });
}

export function addTemporaryOverride(
  payload: AddTemporaryOverridePayload,
): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>('/api/schedules/override', {
    method: 'POST',
    body: {
      ...payload,
      className: payload.className.trim(),
      title: payload.title?.trim() || undefined,
    },
  });
}

export function getAllSchedules(): Promise<SchedulesListResponse> {
  return apiRequest<SchedulesListResponse>('/api/schedules/records');
}

export function getScheduleByClass(className: string): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>(
    `/api/schedules/records/${encodeURIComponent(className.trim())}`,
  );
}

export function deleteSchedule(className: string): Promise<DeleteScheduleResponse> {
  return apiRequest<DeleteScheduleResponse>(
    `/api/schedules/records/${encodeURIComponent(className.trim())}`,
    {
      method: 'DELETE',
    },
  );
}
