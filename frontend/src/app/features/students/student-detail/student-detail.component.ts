import { Component, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  BehaviorSubject, catchError, combineLatest, concat, filter, finalize, map, of, shareReplay, switchMap, take,
} from 'rxjs';
import { Course, CourseSummary, Student, isApiError } from '../../../models/models';
import { StudentStore } from '../../../state/student.store';
import { CourseStore } from '../../../state/course.store';
import { ConfirmService } from '../../../core/services/confirm.service';
import { NotificationService } from '../../../core/services/notification.service';
import { StudentCoursesComponent } from '../student-courses/student-courses.component';

interface ViewState {
  loading: boolean;
  student?: Student;
  error?: string;
}

const TABS = ['profile', 'courses'] as const;

@Component({
  selector: 'app-student-detail',
  imports: [
    AsyncPipe, DatePipe, RouterLink, MatTabsModule, MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, StudentCoursesComponent,
  ],
  template: `
    <a mat-button routerLink="/students"><mat-icon>arrow_back</mat-icon> All students</a>

    @if (vm$ | async; as vm) {
      @if (vm.loading) {
        <div class="center"><mat-spinner diameter="40" /></div>
      } @else if (vm.error) {
        <mat-card class="error-card"><mat-card-content><mat-icon>error</mat-icon> {{ vm.error }}</mat-card-content></mat-card>
      } @else if (vm.student; as s) {
        <div class="page-header">
          <h1>{{ s.firstName }} {{ s.lastName }}</h1>
          <div class="actions">
            <a mat-stroked-button [routerLink]="['/students', s.id, 'edit']"><mat-icon>edit</mat-icon> Edit</a>
            <button mat-stroked-button class="danger-text" (click)="remove(s)"><mat-icon>delete</mat-icon> Delete</button>
          </div>
        </div>

        <mat-tab-group [selectedIndex]="tabIndex$ | async" (selectedIndexChange)="selectTab($event)" animationDuration="150ms">
          <mat-tab label="Profile">
            <mat-card appearance="outlined" class="tab-card">
              <mat-card-content>
                <dl class="details">
                  <dt>First name</dt><dd>{{ s.firstName }}</dd>
                  <dt>Last name</dt><dd>{{ s.lastName }}</dd>
                  <dt>Email</dt><dd><a [href]="'mailto:' + s.email">{{ s.email }}</a></dd>
                  <dt>Date of birth</dt><dd>{{ s.dateOfBirth ? (s.dateOfBirth | date: 'longDate') : '—' }}</dd>
                  <dt>Courses</dt><dd>{{ s.courses.length }}</dd>
                </dl>
              </mat-card-content>
            </mat-card>
          </mat-tab>
          <mat-tab [label]="'Courses (' + s.courses.length + ')'">
            <mat-card appearance="outlined" class="tab-card">
              <mat-card-content>
                <app-student-courses
                  [courses]="s.courses"
                  [available]="(available$ | async) ?? []"
                  [busy]="(busy$ | async) ?? false"
                  (enroll)="enroll(s, $event)"
                  (unenroll)="unenroll(s, $event)"
                />
              </mat-card-content>
            </mat-card>
          </mat-tab>
        </mat-tab-group>
      }
    }
  `,
  styles: `
    .center { display: flex; justify-content: center; padding: 48px; }
    .actions { display: flex; gap: 8px; }
    .tab-card { margin-top: 16px; }
    .details { display: grid; grid-template-columns: 160px 1fr; row-gap: 12px; margin: 0; }
    .details dt { font-weight: 500; color: var(--mat-sys-on-surface-variant); }
    .details dd { margin: 0; }
  `,
})
export class StudentDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly students = inject(StudentStore);
  private readonly courses = inject(CourseStore);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  protected readonly busy$ = new BehaviorSubject(false);

  private readonly id$ = this.route.paramMap.pipe(map((p) => Number(p.get('id'))));

  /** Fetches the student, then follows the live copy in the store (so edits elsewhere show up). */
  protected readonly vm$ = this.id$.pipe(
    switchMap((id) =>
      concat(
        of<ViewState>({ loading: true }),
        this.students.fetch(id).pipe(
          switchMap(() => this.students.selectById(id)),
          map((student): ViewState =>
            student ? { loading: false, student } : { loading: false, error: 'This student was deleted.' },
          ),
          catchError((err) =>
            of<ViewState>({ loading: false, error: isApiError(err) ? err.message : 'Failed to load student' }),
          ),
        ),
      ),
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  protected readonly tabIndex$ = this.route.queryParamMap.pipe(
    map((q) => Math.max(0, TABS.indexOf((q.get('tab') ?? 'profile') as (typeof TABS)[number]))),
  );

  /** Courses the student is not yet enrolled in. */
  protected readonly available$ = combineLatest([this.courses.courses$, this.vm$]).pipe(
    map(([all, vm]): Course[] => {
      const enrolled = new Set(vm.student?.courses.map((c) => c.id) ?? []);
      return all.filter((c) => !enrolled.has(c.id));
    }),
  );

  constructor() {
    this.courses.load();
  }

  protected selectTab(index: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: TABS[index] }, replaceUrl: true });
  }

  protected enroll(student: Student, courseId: number): void {
    this.busy$.next(true);
    this.students
      .enroll(student.id, courseId)
      .pipe(finalize(() => this.busy$.next(false)))
      .subscribe({ next: () => this.notify.success('Enrolled successfully'), error: () => undefined });
  }

  protected unenroll(student: Student, course: CourseSummary): void {
    this.confirm
      .confirm({
        title: 'Unenroll from course',
        message: `Remove ${student.firstName} ${student.lastName} from ${course.code} – ${course.title}?`,
        confirmText: 'Unenroll',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.busy$.next(true);
          return this.students.unenroll(student.id, course.id).pipe(finalize(() => this.busy$.next(false)));
        }),
      )
      .subscribe({ next: () => this.notify.success(`Unenrolled from ${course.code}`), error: () => undefined });
  }

  protected remove(student: Student): void {
    this.confirm
      .confirm({
        title: 'Delete student',
        message: `Delete ${student.firstName} ${student.lastName}? This cannot be undone.`,
        confirmText: 'Delete',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.students.delete(student.id)),
        take(1),
      )
      .subscribe({
        next: () => {
          this.notify.success('Student deleted');
          this.router.navigate(['/students']);
        },
        error: () => undefined,
      });
  }
}
