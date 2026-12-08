import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { CourseRequest } from '../../../models/models';
import { CourseStore } from '../../../state/course.store';
import { NotificationService } from '../../../core/services/notification.service';
import { HasUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { applyServerErrors, controlError } from '../../../shared/utils';

@Component({
  selector: 'app-course-form',
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <a mat-button routerLink="/courses"><mat-icon>arrow_back</mat-icon> All courses</a>
    <h1>{{ id ? 'Edit course' : 'New course' }}</h1>

    <mat-card appearance="outlined" class="form-card">
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="row">
            <mat-form-field appearance="outline">
              <mat-label>Code</mat-label>
              <input matInput formControlName="code" maxlength="20" placeholder="e.g. CS101" />
              <mat-hint>2–20 letters, digits or dashes</mat-hint>
              <mat-error>{{ error('code', 'Code') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Credits</mat-label>
              <input matInput type="number" formControlName="credits" min="1" max="10" />
              <mat-error>{{ error('credits', 'Credits') }}</mat-error>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Title</mat-label>
            <input matInput formControlName="title" maxlength="100" />
            <mat-error>{{ error('title', 'Title') }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Description</mat-label>
            <textarea matInput formControlName="description" rows="4" maxlength="500"></textarea>
            <mat-hint align="end">{{ form.controls.description.value?.length ?? 0 }} / 500</mat-hint>
            <mat-error>{{ error('description', 'Description') }}</mat-error>
          </mat-form-field>

          <div class="form-actions">
            <a mat-button routerLink="/courses">Cancel</a>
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
    .row { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; }
    @media (max-width: 600px) { .row { grid-template-columns: 1fr; } }
  `,
})
export class CourseFormComponent implements OnInit, HasUnsavedChanges {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(CourseStore);
  private readonly notify = inject(NotificationService);

  protected id: number | null = null;
  protected saving = false;
  private saved = false;

  protected readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{2,20}$/)]],
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
    credits: this.fb.control<number | null>(3, [Validators.required, Validators.min(1), Validators.max(10)]),
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = Number(idParam);
      this.form.disable();
      this.store.fetch(this.id).subscribe({
        next: (c) => {
          this.form.reset({ code: c.code, title: c.title, description: c.description ?? '', credits: c.credits });
          this.form.enable();
        },
        error: () => this.router.navigate(['/courses']),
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
    const request: CourseRequest = {
      code: v.code!.trim(),
      title: v.title!.trim(),
      description: v.description?.trim() || null,
      credits: Number(v.credits),
    };
    this.saving = true;
    const op$ = this.id ? this.store.update(this.id, request) : this.store.create(request);
    op$.pipe(finalize(() => (this.saving = false))).subscribe({
      next: (c) => {
        this.saved = true;
        this.notify.success(`Course ${c.code} ${this.id ? 'updated' : 'created'}`);
        this.router.navigate(['/courses']);
      },
      error: (err) => applyServerErrors(this.form, err),
    });
  }
}
