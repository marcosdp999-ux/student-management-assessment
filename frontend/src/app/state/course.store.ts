import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, distinctUntilChanged, filter, map, tap } from 'rxjs';
import { Course, CourseRequest } from '../models/models';
import { CourseApiService } from '../core/services/course-api.service';
import { DataEventsService } from '../core/services/data-events.service';
import { EntityState, initialEntityState, upsert } from './entity-state';

/** RxJS-based store holding the list of courses. */
@Injectable({ providedIn: 'root' })
export class CourseStore {
  private readonly api = inject(CourseApiService);
  private readonly events = inject(DataEventsService);
  private readonly state = new BehaviorSubject<EntityState<Course>>(initialEntityState());

  readonly courses$ = this.select((s) => s.items);
  readonly loading$ = this.select((s) => s.loading);
  readonly error$ = this.select((s) => s.error);

  constructor() {
    // Any student change can affect enrolment counts / rosters.
    this.events.changes$.pipe(filter((e) => e.source === 'student')).subscribe(() => this.refresh());
  }

  load(force = false): void {
    const current = this.state.value;
    if (current.loading || (current.loaded && !force)) {
      return;
    }
    this.patch({ loading: true, error: null });
    this.api.getAll().subscribe({
      next: (items) => this.patch({ items, loading: false, loaded: true }),
      error: (err) => this.patch({ loading: false, error: err?.message ?? 'Failed to load courses' }),
    });
  }

  refresh(): void {
    if (this.state.value.loaded) {
      this.load(true);
    }
  }

  fetch(id: number): Observable<Course> {
    return this.api.getById(id).pipe(tap((c) => this.patch({ items: upsert(this.state.value.items, c) })));
  }

  create(request: CourseRequest): Observable<Course> {
    return this.api.create(request).pipe(
      tap((c) => {
        this.patch({ items: sortByCode(upsert(this.state.value.items, c)) });
        this.events.emit({ source: 'course', action: 'created', id: c.id });
      }),
    );
  }

  update(id: number, request: CourseRequest): Observable<Course> {
    return this.api.update(id, request).pipe(
      tap((c) => {
        this.patch({ items: sortByCode(upsert(this.state.value.items, c)) });
        this.events.emit({ source: 'course', action: 'updated', id });
      }),
    );
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(
      tap(() => {
        this.patch({ items: this.state.value.items.filter((c) => c.id !== id) });
        this.events.emit({ source: 'course', action: 'deleted', id });
      }),
    );
  }

  private patch(partial: Partial<EntityState<Course>>): void {
    this.state.next({ ...this.state.value, ...partial });
  }

  private select<R>(fn: (s: EntityState<Course>) => R): Observable<R> {
    return this.state.pipe(map(fn), distinctUntilChanged());
  }
}

function sortByCode(items: Course[]): Course[] {
  return [...items].sort((a, b) => a.code.localeCompare(b.code));
}
