import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CvService } from '../../services/cv.service';
import { Cv, CvResult } from '../../models/cv';
import { CvCardComponent } from '../../components/cv-card/cv-card.component';
@Component({
  selector: 'app-cv-list',
  imports: [CvCardComponent],
  templateUrl: './cv-list.component.html',
})
export class CvListComponent {
  private readonly service = inject(CvService);
  private readonly destroyRef = inject(DestroyRef);
  readonly result = signal<CvResult<Cv[]> | null>(null);
  readonly loading = signal(true);
  constructor() {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    this.service
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        this.result.set(result);
        this.loading.set(false);
      });
  }
}
