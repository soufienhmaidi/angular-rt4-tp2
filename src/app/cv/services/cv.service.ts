import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, Observable, of, tap, throwError, timeout } from 'rxjs';
import { API_BASE_URL } from '../../core/api.config';
import { NotificationService } from '../../core/notification.service';
import { AuthService } from '../../auth/services/auth.service';
import { Cv, CvResult } from '../models/cv';
import { FAKE_CVS } from '../data/fake-cvs';
@Injectable({ providedIn: 'root' })
export class CvService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_BASE_URL);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly removedFakeIds = new Set<number>();
  list(): Observable<CvResult<Cv[]>> {
    return this.http.get<Cv[]>(`${this.api}/personnes`).pipe(
      timeout(10000),
      map((data) => {
        if (!Array.isArray(data)) throw new Error('Liste invalide');
        return { data, source: 'api' as const };
      }),
      catchError(() => {
        this.notifications.show(
          'Problème de récupération des CV : les fiches fictives sont affichées.',
        );
        return of({
          data: FAKE_CVS.filter((cv) => !this.removedFakeIds.has(cv.id)),
          source: 'fallback' as const,
        });
      }),
    );
  }
  detail(id: number): Observable<CvResult<Cv>> {
    return this.http.get<Cv>(`${this.api}/personnes/${id}`).pipe(
      timeout(10000),
      map((data) => {
        if (!data || Number(data.id) !== id) throw new Error('Fiche invalide');
        return { data, source: 'api' as const };
      }),
      catchError((error: unknown) => {
        const fake = FAKE_CVS.find((cv) => cv.id === id && !this.removedFakeIds.has(id));
        // Un vrai 404 n'est pas une panne. Les ids fictifs restent consultables
        // lorsque la liste de secours a été affichée.
        if (error instanceof HttpErrorResponse && error.status === 404 && !fake) {
          return throwError(() => new Error('CV introuvable.'));
        }
        this.notifications.show(
          'Problème de récupération du détail du CV. Recherche dans les fiches fictives.',
        );
        return fake
          ? of({ data: { ...fake }, source: 'fallback' as const })
          : throwError(
              () => new Error('Ce CV est introuvable, y compris dans les fiches fictives.'),
            );
      }),
    );
  }
  remove(record: CvResult<Cv>): Observable<void> {
    if (!this.auth.isAuthenticated())
      return throwError(() => new Error('Connexion requise pour supprimer un CV.'));
    if (record.source === 'fallback') {
      // Un id fictif ne doit jamais provoquer une suppression sur l’API partagée.
      this.removedFakeIds.add(record.data.id);
      return of(undefined);
    }
    return this.http.delete<void>(`${this.api}/personnes/${record.data.id}`).pipe(
      timeout(10000),
      tap(() => this.notifications.show('Le CV a été supprimé.', 'success')),
      catchError((error: unknown) => {
        const message =
          error instanceof HttpErrorResponse && error.status === 403
            ? 'Vous ne disposez pas du droit de supprimer ce CV.'
            : 'Suppression impossible. Le CV a été conservé.';
        this.notifications.show(message);
        return throwError(() => error);
      }),
    );
  }
}
