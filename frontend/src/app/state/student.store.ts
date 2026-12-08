import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, distinctUntilChanged, filter, map, tap } from 'rxjs';
import { Student, StudentRequest } from '../models/models';
import { StudentApiService } from '../core/services/student-api.service';
import { DataEventsService } from '../core/services/data-events.service';
import { EntityState, initialEntityState, upsert } from './entity-state';

/**
 * RxJS-based store holding the list of students. Components subscribe to the exposed
 * observables; all mutations go through this class so every view stays in sync.
 */
@Injectable({ providedIn: 'root' })
export class StudentStore {
  private readonly api = inject(StudentApiService);
  private readonly events = inject(DataEventsService);
  private readonly state = new BehaviorSubject<EntityState<Student>>(initialEntityState());

  readonly students$ = this.select((s) => s.items);
  readonly loading$ = this.select((s) => s.loading);
  readonly error$ = this.select((s) => s.error);

  constructor() {
    // Courses changed (renamed/deleted) -> embedded course summaries may be stale.
    this.events.changes$
      .pipe(filter((e) => e.source === 'course' && e.action !== 'created'))
      .subscribe(() => this.refresh());
  }

  load(force = false): void {
    const current = this.state.value;
    if (current.loading || (current.loaded && !force)) {
      return;
    }
    this.patch({ loading: true, error: null });
    this.api.getAll().subscribe({
      next: (items) => this.patch({ items, loading: false, loaded: true }),
      error: (err) => this.patch({ loading: false, error: err?.message ?? 'Failed to load students' }),
    });
  }

  /** Reloads only if data was loaded before (otherwise the next load() will fetch it). */
  refresh(): void {
    if (this.state.value.loaded) {
      this.load(true);
    }
  }

  /** Live view of one student from the cache (populate it with fetch()). */
  selectById(id: number): Observable<Student | undefined> {
    return this.students$.pipe(map((list) => list.find((s) => s.id === id)));
  }

  fetch(id: number): Observable<Student> {
    return this.api.getById(id).pipe(tap((s) => this.patch({ items: upsert(this.state.value.items, s) })));
  }

  create(request: StudentRequest): Observable<Student> {
    return this.api.create(request).pipe(
      tap((s) => {
        this.patch({ items: upsert(this.state.value.items, s) });
        this.events.emit({ source: 'student', action: 'created', id: s.id });
      }),
    );
  }

  update(id: number, request: StudentRequest): Observable<Student> {
    return this.api.update(id, request).pipe(
      tap((s) => {
        this.patch({ items: upsert(this.state.value.items, s) });
        this.events.emit({ source: 'student', action: 'updated', id });
      }),
    );
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(
      tap(() => {
        this.patch({ items: this.state.value.items.filter((s) => s.id !== id) });
        this.events.emit({ source: 'student', action: 'deleted', id });
      }),
    );
  }

  enroll(studentId: number, courseId: number): Observable<Student> {
    return this.api.enroll(studentId, courseId).pipe(tap((s) => this.afterEnrollmentChange(s)));
  }

  unenroll(studentId: number, courseId: number): Observable<Student> {
    return this.api.unenroll(studentId, courseId).pipe(tap((s) => this.afterEnrollmentChange(s)));
  }

  private afterEnrollmentChange(student: Student): void {
    this.patch({ items: upsert(this.state.value.items, student) });
    this.events.emit({ source: 'student', action: 'enrollment', id: student.id });
  }

  private patch(partial: Partial<EntityState<Student>>): void {
    this.state.next({ ...this.state.value, ...partial });
  }

  private select<R>(fn: (s: EntityState<Student>) => R): Observable<R> {
    return this.state.pipe(map(fn), distinctUntilChanged());
  }
}
