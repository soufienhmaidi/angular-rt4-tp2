import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { map, Observable, tap, timeout } from 'rxjs';
import { API_BASE_URL } from '../../core/api.config';
import { LoginCredentials, LoginResponse, Session, SESSION_KEY } from '../models/session';
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_BASE_URL);
  readonly session = signal<Session | null>(this.restore());
  isAuthenticated(): boolean {
    const value = this.session();
    // Une lecture depuis un template ou computed ne modifie jamais la session.
    return value !== null && value.expiresAt > Date.now();
  }
  clearExpiredSession(): void {
    const value = this.session();
    if (value && value.expiresAt <= Date.now()) this.logout();
  }
  token(): string | null {
    return this.isAuthenticated() ? this.session()!.token : null;
  }
  login(credentials: LoginCredentials): Observable<Session> {
    // HttpParams est immutable : set() renvoie la nouvelle instance.
    const params = new HttpParams().set('include', 'user');
    return this.http.post<LoginResponse>(`${this.api}/Users/login`, credentials, { params }).pipe(
      timeout(10000),
      map((response) => {
        const created = Date.parse(response.created);
        if (
          typeof response.id !== 'string' ||
          !response.id ||
          !Number.isFinite(created) ||
          !Number.isFinite(response.ttl) ||
          response.ttl <= 0
        )
          throw new Error('Réponse de connexion invalide.');
        const value = {
          token: response.id,
          email: credentials.email,
          expiresAt: created + response.ttl * 1000,
        };
        if (value.expiresAt <= Date.now()) throw new Error('La session reçue est déjà expirée.');
        return value;
      }),
      tap((value) => {
        this.session.set(value);
        try {
          localStorage.setItem(SESSION_KEY, JSON.stringify(value));
        } catch {
          /* Session en mémoire si le stockage est bloqué. */
        }
      }),
    );
  }
  logout(): void {
    this.session.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* Stockage indisponible. */
    }
  }
  private restore(): Session | null {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (
        value &&
        typeof value === 'object' &&
        'token' in value &&
        typeof value.token === 'string' &&
        value.token.length > 0 &&
        'email' in value &&
        typeof value.email === 'string' &&
        'expiresAt' in value &&
        typeof value.expiresAt === 'number' &&
        value.expiresAt > Date.now()
      )
        return value as Session;
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* Une donnée locale invalide ne doit pas bloquer le démarrage. */
    }
    return null;
  }
}
