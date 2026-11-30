import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../auth/services/auth.service';
import { Cv, CvResult } from '../../models/cv';
import { CvService } from '../../services/cv.service';
import { AvatarComponent } from '../../../shared/avatar/avatar.component';
@Component({
  selector: 'app-cv-detail',
  imports: [RouterLink, AvatarComponent],
  templateUrl: './cv-detail.component.html',
})
export class CvDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(CvService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly record = signal<CvResult<Cv> | null>(null);
  readonly loading = signal(true);
  readonly deleting = signal(false);
  readonly error = signal('');
  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        distinctUntilChanged(),
        switchMap((id) => {
          this.record.set(null);
          this.error.set('');
          this.loading.set(true);
          if (!Number.isInteger(id) || id < 1) {
            this.error.set('Identifiant de CV invalide.');
            return of(null);
          }
          return this.service.detail(id).pipe(
            catchError((error: Error) => {
              this.error.set(error.message);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((record) => {
        this.record.set(record);
        this.loading.set(false);
      });
  }
  remove(): void {
    const record = this.record();
    if (!record || this.deleting()) return;
    if (!this.auth.isAuthenticated()) {
      void this.router.navigate(['/connexion'], {
        queryParams: { returnUrl: `/cvs/${record.data.id}/supprimer` },
      });
      return;
    }
    this.deleting.set(true);
    this.error.set('');
    this.service
      .remove(record)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigate(['/cvs']);
        },
        error: () => {
          this.deleting.set(false);
          this.error.set(
            'Le CV n’a pas été supprimé. Réessayez après avoir vérifié votre connexion et vos droits.',
          );
        },
      });
  }
}
