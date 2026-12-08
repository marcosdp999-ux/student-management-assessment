import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../../models/models';
import { NotificationService } from '../services/notification.service';

/** Converts any HTTP failure into an ApiError and shows a toast with a readable message. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  return next(req).pipe(
    catchError((err: unknown) => {
      const apiError = toApiError(err);
      notifications.error(apiError.message);
      return throwError(() => apiError);
    }),
  );
};

export function toApiError(err: unknown): ApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return { status: 0, message: 'Cannot reach the server. Is the backend running?', fieldErrors: {} };
    }
    const body = err.error;
    if (body && typeof body === 'object' && 'message' in body) {
      const fieldErrors = (body.fieldErrors ?? {}) as Record<string, string>;
      const details = Object.values(fieldErrors);
      const message =
        details.length && body.message === 'Validation failed'
          ? `Validation failed: ${details.join('; ')}`
          : String(body.message);
      return { status: err.status, message, fieldErrors };
    }
    return { status: err.status, message: `Request failed (${err.status} ${err.statusText})`, fieldErrors: {} };
  }
  return { status: -1, message: 'An unexpected error occurred', fieldErrors: {} };
}
