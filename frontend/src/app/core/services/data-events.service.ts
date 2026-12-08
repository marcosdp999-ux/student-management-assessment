import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type EntityKind = 'student' | 'course';

export interface DataChangeEvent {
  source: EntityKind;
  action: 'created' | 'updated' | 'deleted' | 'enrollment';
  id: number;
}

/**
 * Application-wide event bus. Stores publish here after a successful mutation so that
 * other stores/components can react (e.g. course enrolment counts refresh when a student changes).
 */
@Injectable({ providedIn: 'root' })
export class DataEventsService {
  private readonly subject = new Subject<DataChangeEvent>();
  readonly changes$ = this.subject.asObservable();

  emit(event: DataChangeEvent): void {
    this.subject.next(event);
  }
}
