import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { fromIsoDate, toIsoDate } from './shared/utils';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app shell with navigation tabs', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('Student Management');
    expect(el.querySelectorAll('a[mat-tab-link]').length).toBe(2);
  });
});

describe('date utils', () => {
  it('round-trips ISO dates without timezone shift', () => {
    expect(toIsoDate(fromIsoDate('2001-01-31'))).toBe('2001-01-31');
    expect(toIsoDate(null)).toBeNull();
  });
});
