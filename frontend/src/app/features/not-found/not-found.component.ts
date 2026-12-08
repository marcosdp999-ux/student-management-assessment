import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="not-found">
      <mat-icon class="big">explore_off</mat-icon>
      <h1>Page not found</h1>
      <p class="muted">The page you are looking for doesn't exist.</p>
      <a mat-flat-button routerLink="/students">Go to students</a>
    </div>
  `,
  styles: `
    .not-found { text-align: center; padding: 64px 16px; }
    .big { font-size: 64px; width: 64px; height: 64px; color: var(--mat-sys-outline); }
  `,
})
export class NotFoundComponent {}
