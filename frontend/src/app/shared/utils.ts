import { FormGroup } from '@angular/forms';
import { ApiError, isApiError } from '../models/models';

/** Formats a Date as yyyy-MM-dd using local time (avoids UTC off-by-one from toISOString). */
export function toIsoDate(date: Date | null | undefined): string | null {
  if (!date) {
    return null;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parses yyyy-MM-dd into a local Date. */
export function fromIsoDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Copies backend field validation errors onto the matching form controls. Returns true if any applied. */
export function applyServerErrors(form: FormGroup, err: unknown): boolean {
  if (!isApiError(err)) {
    return false;
  }
  let applied = false;
  for (const [field, message] of Object.entries((err as ApiError).fieldErrors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}

/** Human-readable message for the first error on a control (client-side or server-side). */
export function controlError(form: FormGroup, name: string, label: string): string {
  const errors = form.get(name)?.errors;
  if (!errors) {
    return '';
  }
  if (errors['server']) return errors['server'];
  if (errors['required']) return `${label} is required`;
  if (errors['email']) return 'Enter a valid email address';
  if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters`;
  if (errors['min']) return `${label} must be at least ${errors['min'].min}`;
  if (errors['max']) return `${label} must be at most ${errors['max'].max}`;
  if (errors['pattern']) return `${label} has an invalid format`;
  if (errors['matDatepickerParse']) return 'Enter a valid date';
  if (errors['matDatepickerMax']) return `${label} must be in the past`;
  return `${label} is invalid`;
}
