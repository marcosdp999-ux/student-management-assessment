import { Component, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { filter, switchMap } from 'rxjs';
import { Course } from '../../../models/models';
import { CourseStore } from '../../../state/course.store';
import { ConfirmService } from '../../../core/services/confirm.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-course-list',
  imports: [AsyncPipe, RouterLink, MatTableModule, MatButtonModule, MatIconModule, MatTooltipModule, MatCardModule],
  template: `
    <div class="page-header">
      <h1>Courses</h1>
      <a mat-flat-button routerLink="/courses/new"><mat-icon>add</mat-icon> New course</a>
    </div>

    @if (store.error$ | async; as error) {
      <mat-card class="error-card">
        <mat-card-content>
          <mat-icon>error</mat-icon> {{ error }}
          <button mat-button (click)="store.load(true)">Retry</button>
        </mat-card-content>
      </mat-card>
    }

    @if (store.courses$ | async; as courses) {
      <table mat-table [dataSource]="courses" class="mat-elevation-z1">
        <ng-container matColumnDef="code">
          <th mat-header-cell *matHeaderCellDef>Code</th>
          <td mat-cell *matCellDef="let c"><strong>{{ c.code }}</strong></td>
        </ng-container>
        <ng-container matColumnDef="title">
          <th mat-header-cell *matHeaderCellDef>Title</th>
          <td mat-cell *matCellDef="let c">
            {{ c.title }}
            @if (c.description) {
              <div class="muted small">{{ c.description }}</div>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="credits">
          <th mat-header-cell *matHeaderCellDef>Credits</th>
          <td mat-cell *matCellDef="let c">{{ c.credits }}</td>
        </ng-container>
        <ng-container matColumnDef="enrolled">
          <th mat-header-cell *matHeaderCellDef>Enrolled</th>
          <td mat-cell *matCellDef="let c">
            <span [matTooltip]="rosterTooltip(c)" class="enrolled">
              <mat-icon inline>group</mat-icon> {{ c.enrolledCount }}
            </span>
          </td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef class="actions-col"></th>
          <td mat-cell *matCellDef="let c" class="actions-col">
            <a mat-icon-button [routerLink]="['/courses', c.id, 'edit']" matTooltip="Edit"><mat-icon>edit</mat-icon></a>
            <button mat-icon-button (click)="remove(c)" matTooltip="Delete"><mat-icon>delete</mat-icon></button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell no-data" [attr.colspan]="columns.length">No courses yet.</td>
        </tr>
      </table>
    }
  `,
  styles: `
    table { width: 100%; }
    .small { font-size: 12px; }
    .enrolled { display: inline-flex; align-items: center; gap: 4px; cursor: default; }
  `,
})
export class CourseListComponent implements OnInit {
  protected readonly store = inject(CourseStore);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  protected readonly columns = ['code', 'title', 'credits', 'enrolled', 'actions'];

  ngOnInit(): void {
    this.store.load();
  }

  protected rosterTooltip(c: Course): string {
    return c.students.length ? c.students.map((s) => `${s.firstName} ${s.lastName}`).join(', ') : 'No students enrolled';
  }

  protected remove(course: Course): void {
    const warning = course.enrolledCount
      ? ` ${course.enrolledCount} student(s) are enrolled and will be unenrolled.`
      : '';
    this.confirm
      .confirm({
        title: 'Delete course',
        message: `Delete ${course.code} – ${course.title}?${warning}`,
        confirmText: 'Delete',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.store.delete(course.id)),
      )
      .subscribe({ next: () => this.notify.success(`${course.code} deleted`), error: () => undefined });
  }
}
