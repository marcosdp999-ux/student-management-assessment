import { Routes } from '@angular/router';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'students' },
  {
    path: 'students',
    children: [
      {
        path: '',
        title: 'Students',
        loadComponent: () =>
          import('./features/students/student-list/student-list.component').then((m) => m.StudentListComponent),
      },
      {
        path: 'new',
        title: 'New student',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/students/student-form/student-form.component').then((m) => m.StudentFormComponent),
      },
      {
        path: ':id',
        title: 'Student',
        loadComponent: () =>
          import('./features/students/student-detail/student-detail.component').then((m) => m.StudentDetailComponent),
      },
      {
        path: ':id/edit',
        title: 'Edit student',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/students/student-form/student-form.component').then((m) => m.StudentFormComponent),
      },
    ],
  },
  {
    path: 'courses',
    children: [
      {
        path: '',
        title: 'Courses',
        loadComponent: () =>
          import('./features/courses/course-list/course-list.component').then((m) => m.CourseListComponent),
      },
      {
        path: 'new',
        title: 'New course',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/courses/course-form/course-form.component').then((m) => m.CourseFormComponent),
      },
      {
        path: ':id/edit',
        title: 'Edit course',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/courses/course-form/course-form.component').then((m) => m.CourseFormComponent),
      },
    ],
  },
  {
    path: '**',
    title: 'Not found',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
