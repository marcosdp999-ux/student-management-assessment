import { Component, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { StudentRequest } from '../../../models/models';
import { StudentStore } from '../../../state/student.store';
import { CourseStore } from '../../../state/course.store';
import { NotificationService } from '../../../core/services/notification.service';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { applyServerErrors, controlError, fromIsoDate, toIsoDate } from '../../../shared/utils';

@Component({
  selector: 'app-student-form',
  imports: [
    AsyncPipe, ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <a mat-button [routerLink]="id ? ['/students', id] : ['/students']"><mat-icon>arrow_back</mat-icon> Back</a>
    <h1>{{ id ? 'Edit student' : 'New student' }}</h1>

    <mat-card appearance="outlined" class="form-card">
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>First name</mat-label>
              <input matInput formControlName="firstName" maxlength="50" autocomplete="given-name" />
              <mat-error>{{ error('firstName', 'First name') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Last name</mat-label>
              <input matInput formControlName="lastName" maxlength="50" autocomplete="family-name" />
              <mat-error>{{ error('lastName', 'Last name') }}</mat-error>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            <mat-error>{{ error('email', 'Email') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Date of birth (optional)</mat-label>
            <input matInput [matDatepicker]="picker" formControlName="dateOfBirth" [max]="maxDate" placeholder="MM/DD/YYYY" />
            <mat-datepicker-toggle matIconSuffix [for]="picker" />
            <mat-datepicker #picker startView="multi-year" />
            <mat-error>{{ error('dateOfBirth', 'Date of birth') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Enrolled courses</mat-label>
            <mat-select formControlName="courseIds" multiple>
              @for (c of courses$ | async; track c.id) {
                <mat-option [value]="c.id">{{ c.code }} – {{ c.title }}</mat-option>
              }
            </mat-select>
            <mat-error>{{ error('courseIds', 'Courses') }}</mat-error>
          </mat-form-field>

          <div class="form-actions">
            <a mat-button [routerLink]="id ? ['/students', id] : ['/students']">Cancel</a>
            <button mat-flat-button type="submit" [disabled]="saving">
              <mat-icon>save</mat-icon> {{ saving ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    form { display: flex; flex-direction: column; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 600px) { .row { grid-template-columns: 1fr; } }
  `,
})
export class StudentFormComponent implements OnInit, HasUnsavedChanges {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly students = inject(StudentStore);
  private readonly courseStore = inject(CourseStore);
  private readonly notify = inject(NotificationService);

  protected readonly courses$ = this.courseStore.courses$;
  protected readonly maxDate = new Date(new Date().setDate(new Date().getDate() - 1));
  protected id: number | null = null;
  protected saving = false;
  private saved = false;

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(50)]],
    lastName: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    dateOfBirth: this.fb.control<Date | null>(null),
    courseIds: this.fb.nonNullable.control<number[]>([]),
  });

  ngOnInit(): void {
    this.courseStore.load();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = Number(idParam);
      this.form.disable();
      this.students.fetch(this.id).subscribe({
        next: (s) => {
          this.form.reset({
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            dateOfBirth: fromIsoDate(s.dateOfBirth),
            courseIds: s.courses.map((c) => c.id),
          });
          this.form.enable();
        },
        error: () => this.router.navigate(['/students']),
      });
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saved;
  }

  protected error(name: string, label: string): string {
    return controlError(this.form, name, label);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const request: StudentRequest = {
      firstName: v.firstName!.trim(),
      lastName: v.lastName!.trim(),
      email: v.email!.trim(),
      dateOfBirth: toIsoDate(v.dateOfBirth),
      courseIds: v.courseIds,
    };
    this.saving = true;
    const op$ = this.id ? this.students.update(this.id, request) : this.students.create(request);
    op$.pipe(finalize(() => (this.saving = false))).subscribe({
      next: (s) => {
        this.saved = true;
        this.notify.success(`Student ${s.firstName} ${s.lastName} ${this.id ? 'updated' : 'created'}`);
        this.router.navigate(['/students', s.id]);
      },
      error: (err) => applyServerErrors(this.form, err),
    });
  }
}
