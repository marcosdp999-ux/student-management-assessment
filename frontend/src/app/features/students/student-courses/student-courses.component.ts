import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Course, CourseSummary } from '../../../models/models';

/**
 * Presentational child component: shows a student's enrollments and lets the user
 * enroll/unenroll. It does no I/O itself – it receives data via inputs and reports
 * user intent to the parent via outputs.
 */
@Component({
  selector: 'app-student-courses',
  imports: [FormsModule, MatListModule, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule, MatTooltipModule],
  template: `
    <div class="enroll-row">
      <mat-form-field appearance="outline" class="course-select">
        <mat-label>Add a course</mat-label>
        <mat-select [ngModel]="selected()" (ngModelChange)="selected.set($event)" [disabled]="!available().length">
          @for (c of available(); track c.id) {
            <mat-option [value]="c.id">{{ c.code }} – {{ c.title }} ({{ c.credits }} cr)</mat-option>
          }
        </mat-select>
        @if (!available().length) {
          <mat-hint>No more courses available</mat-hint>
        }
      </mat-form-field>
      <button mat-flat-button [disabled]="selected() === null || busy()" (click)="submitEnroll()">
        <mat-icon>add</mat-icon> Enroll
      </button>
    </div>

    <h3>Enrolled courses ({{ courses().length }}) · {{ totalCredits() }} credits</h3>
    <mat-list>
      @for (c of courses(); track c.id) {
        <mat-list-item>
          <mat-icon matListItemIcon>menu_book</mat-icon>
          <span matListItemTitle>{{ c.code }} – {{ c.title }}</span>
          <span matListItemLine>{{ c.credits }} credits</span>
          <button matListItemMeta mat-icon-button matTooltip="Unenroll" [disabled]="busy()" (click)="unenroll.emit(c)">
            <mat-icon>remove_circle_outline</mat-icon>
          </button>
        </mat-list-item>
      } @empty {
        <p class="muted">Not enrolled in any courses.</p>
      }
    </mat-list>
  `,
  styles: `
    .enroll-row { display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    .course-select { flex: 1; min-width: 260px; }
  `,
})
export class StudentCoursesComponent {
  readonly courses = input.required<CourseSummary[]>();
  readonly available = input.required<Course[]>();
  readonly busy = input(false);

  readonly enroll = output<number>();
  readonly unenroll = output<CourseSummary>();

  protected readonly selected = signal<number | null>(null);
  protected readonly totalCredits = computed(() => this.courses().reduce((sum, c) => sum + c.credits, 0));

  protected submitEnroll(): void {
    const id = this.selected();
    if (id !== null) {
      this.enroll.emit(id);
      this.selected.set(null);
    }
  }
}
