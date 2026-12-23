export type UserRole = 'admin' | 'user';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface AuthUser {
  id: string;
  fullName: string;
  studentId: string;
  role: UserRole;
  className?: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface StudentListItem {
  fullName: string;
  studentId: string;
  className: string;
}

export interface StudentDetail {
  _id: string;
  fullName: string;
  studentId: string;
  role: UserRole;
  className: string;
  createdAt: string;
}

export interface CreateStudentPayload {
  fullName: string;
  password: string;
  className: string;
}

export interface CreateStudentResponse {
  message: string;
  student: AuthUser;
}

export interface StudentsListResponse {
  success: boolean;
  message: string;
  count: number;
  list: StudentListItem[];
}

export interface StudentDetailResponse {
  message: string;
  student: StudentDetail;
}

export interface TimeWindow {
  days: DayOfWeek[];
  startTime: string;
  lateThreshold: string;
  endTime: string;
}

export interface TemporaryOverride extends TimeWindow {
  _id?: string;
  title: string;
  startDate: string;
  endDate: string;
}

export interface ScheduleRecord {
  _id: string;
  className: string;
  isActive: boolean;
  regularSchedule: TimeWindow[];
  temporaryOverrides: TemporaryOverride[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveRegularSchedulePayload {
  className: string;
  regularSchedule: TimeWindow[];
}

export interface AddTemporaryOverridePayload {
  className: string;
  title?: string;
  startDate: string;
  endDate: string;
  days: DayOfWeek[];
  startTime: string;
  lateThreshold: string;
  endTime: string;
}

export interface ScheduleResponse {
  success: boolean;
  message?: string;
  data: ScheduleRecord;
}

export interface SchedulesListResponse {
  success: boolean;
  data: ScheduleRecord[];
}

export interface DeleteScheduleResponse {
  success: boolean;
  message: string;
  data: string;
}

export interface AttendanceRecord {
  _id: string;
  studentId: string;
  className: string;
  status: AttendanceStatus;
  date: string;
  checkInTime: string;
}

export interface AttendanceListResponse {
  success: boolean;
  count: number;
  data: AttendanceRecord[];
}

export interface AttendanceMutationResponse {
  success: boolean;
  message: string;
  data: AttendanceRecord;
}

export interface UpdateAttendancePayload {
  date: string;
  status: AttendanceStatus;
  className?: string;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export type WindowLiveState =
  | { state: 'no-class'; label: string }
  | { state: 'upcoming'; label: string; window: TimeWindow; source: 'regular' | 'override'; title?: string }
  | { state: 'open'; label: string; window: TimeWindow; source: 'regular' | 'override'; title?: string }
  | { state: 'late'; label: string; window: TimeWindow; source: 'regular' | 'override'; title?: string }
  | { state: 'closed'; label: string; window: TimeWindow; source: 'regular' | 'override'; title?: string };
