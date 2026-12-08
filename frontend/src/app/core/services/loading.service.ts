import { Injectable } from '@angular/core';
import { BehaviorSubject, debounceTime, distinctUntilChanged, map } from 'rxjs';

/** Tracks the number of in-flight HTTP requests for the global progress bar. */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pending = new BehaviorSubject<number>(0);

  readonly loading$ = this.pending.pipe(
    map((n) => n > 0),
    distinctUntilChanged(),
    debounceTime(0),
  );

  start(): void {
    this.pending.next(this.pending.value + 1);
  }

  stop(): void {
    this.pending.next(Math.max(0, this.pending.value - 1));
  }
}
