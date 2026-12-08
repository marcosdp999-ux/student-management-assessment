import { Component, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { combineLatest, debounceTime, filter, map, startWith, switchMap } from 'rxjs';
import { Student } from '../../../models/models';
import { StudentStore } from '../../../state/student.store';
import { ConfirmService } from '../../../core/services/confirm.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-student-list',
  imports: [
    AsyncPipe, ReactiveFormsModule, RouterLink, MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatChipsModule, MatTooltipModule, MatCardModule,
  ],
  template: `
    <div class="page-header">
      <h1>Students</h1>
      <a mat-flat-button routerLink="/students/new"><mat-icon>person_add</mat-icon> New student</a>
    </div>

    <mat-form-field appearance="outline" class="search">
      <mat-label>Search by name, email or course</mat-label>
      <mat-icon matPrefix>search</mat-icon>
      <input matInput [formControl]="search" />
      @if (search.value) {
        <button matSuffix mat-icon-button aria-label="Clear search" (click)="search.setValue('')">
          <mat-icon>close</mat-icon>
        </button>
      }
    </mat-form-field>

    @if (error$ | async; as error) {
      <mat-card class="error-card">
        <mat-card-content>
          <mat-icon>error</mat-icon> {{ error }}
          <button mat-button (click)="store.load(true)">Retry</button>
        </mat-card-content>
      </mat-card>
    }

    @if (students$ | async; as students) {
      <table mat-table [dataSource]="students" class="mat-elevation-z1">
        <ng-container matColumnDef="name">
          <th mat-header-cell *matHeaderCellDef>Name</th>
          <td mat-cell *matCellDef="let s">
            <a [routerLink]="['/students', s.id]" class="name-link">{{ s.lastName }}, {{ s.firstName }}</a>
          </td>
        </ng-container>
        <ng-container matColumnDef="email">
          <th mat-header-cell *matHeaderCellDef>Email</th>
          <td mat-cell *matCellDef="let s">{{ s.email }}</td>
        </ng-container>
        <ng-container matColumnDef="courses">
          <th mat-header-cell *matHeaderCellDef>Courses</th>
          <td mat-cell *matCellDef="let s">
            <mat-chip-set>
              @for (c of s.courses; track c.id) {
                <mat-chip [matTooltip]="c.title">{{ c.code }}</mat-chip>
              } @empty {
                <span class="muted">None</span>
              }
            </mat-chip-set>
          </td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef class="actions-col"></th>
          <td mat-cell *matCellDef="let s" class="actions-col">
            <a mat-icon-button [routerLink]="['/students', s.id]" matTooltip="View"><mat-icon>visibility</mat-icon></a>
            <a mat-icon-button [routerLink]="['/students', s.id, 'edit']" matTooltip="Edit"><mat-icon>edit</mat-icon></a>
            <button mat-icon-button (click)="remove(s)" matTooltip="Delete"><mat-icon>delete</mat-icon></button>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="columns"></tr>
        <tr mat-row *matRowDef="let row; columns: columns"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell no-data" [attr.colspan]="columns.length">
            {{ search.value ? 'No students match "' + search.value + '"' : 'No students yet.' }}
          </td>
        </tr>
      </table>
    }
  `,
  styles: `
    .search { width: 100%; max-width: 420px; }
    .name-link { font-weight: 500; color: var(--mat-sys-primary); text-decoration: none; }
    table { width: 100%; }
  `,
})
export class StudentListComponent implements OnInit {
  protected readonly store = inject(StudentStore);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotificationService);

  protected readonly columns = ['name', 'email', 'courses', 'actions'];
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly error$ = this.store.error$;

  /** Combines the store stream with the debounced search box. */
  protected readonly students$ = combineLatest([
    this.store.students$,
    this.search.valueChanges.pipe(startWith(''), debounceTime(200), map((t) => t.trim().toLowerCase())),
  ]).pipe(map(([students, term]) => (term ? students.filter((s) => matches(s, term)) : students)));

  ngOnInit(): void {
    this.store.load();
  }

  protected remove(student: Student): void {
    const name = `${student.firstName} ${student.lastName}`;
    this.confirm
      .confirm({
        title: 'Delete student',
        message: `Delete ${name}? Their ${student.courses.length} enrollment(s) will also be removed.`,
        confirmText: 'Delete',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.store.delete(student.id)),
      )
      .subscribe({ next: () => this.notify.success(`${name} deleted`), error: () => undefined });
  }
}

function matches(s: Student, term: string): boolean {
  return (
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(term) ||
    s.email.toLowerCase().includes(term) ||
    s.courses.some((c) => c.code.toLowerCase().includes(term) || c.title.toLowerCase().includes(term))
  );
}
