export interface CourseSummary {
  id: number;
  code: string;
  title: string;
  credits: number;
}

export interface StudentSummary {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Student {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  /** ISO date (yyyy-MM-dd) or null */
  dateOfBirth: string | null;
  courses: CourseSummary[];
}

export interface StudentRequest {
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string | null;
  /** When omitted the backend keeps the current enrollments. */
  courseIds?: number[];
}

export interface Course {
  id: number;
  code: string;
  title: string;
  description: string | null;
  credits: number;
  enrolledCount: number;
  students: StudentSummary[];
}

export interface CourseRequest {
  code: string;
  title: string;
  description: string | null;
  credits: number;
}

/** Normalised error produced by the HTTP error interceptor. */
export interface ApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
}

export function isApiError(e: unknown): e is ApiError {
  return !!e && typeof e === 'object' && 'status' in e && 'message' in e && 'fieldErrors' in e;
}
