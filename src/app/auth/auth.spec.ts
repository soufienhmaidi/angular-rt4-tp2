import { computed } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './services/auth.service';
import { SESSION_KEY } from './models/session';
import { authInterceptor } from './interceptors/auth.interceptor';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';
import { API_BASE_URL } from '../core/api.config';
import { NotificationService } from '../core/notification.service';
import { blacklistedEmailValidator } from './validators/blacklisted-email.validator';
import { FormControl } from '@angular/forms';

describe('Authentification, guards, validateur et intercepteur', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });
  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });
  const session = () => ({
    token: 'opaque-token',
    email: 'a@example.test',
    expiresAt: Date.now() + 60000,
  });
  it('restaure une session valide après rechargement', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session()));
    const restored = TestBed.runInInjectionContext(() => new AuthService());
    expect(restored.token()).toBe('opaque-token');
  });
  it('ignore une session locale corrompue', () => {
    localStorage.setItem(SESSION_KEY, '{invalid');
    const restored = TestBed.runInInjectionContext(() => new AuthService());
    expect(restored.isAuthenticated()).toBe(false);
  });
  it('ignore et efface une session locale expirée au démarrage', () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...session(), expiresAt: Date.now() - 1 }));
    const restored = TestBed.runInInjectionContext(() => new AuthService());
    expect(restored.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('refuse les e-mails blacklistés sans tenir compte de la casse', () => {
    const validator = blacklistedEmailValidator(['spam@example.com']);
    expect(validator(new FormControl(' SPAM@example.com '))).toEqual({ blacklistedEmail: true });
    expect(validator(new FormControl('valid@example.com'))).toBeNull();
  });
  it('stocke le token du login dans localStorage avec son expiration', () => {
    auth.login({ email: 'a@example.test', password: '1234' }).subscribe();
    const req = backend.expectOne('/api/Users/login?include=user');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.email).toBe('a@example.test');
    req.flush({ id: 'new-token', ttl: 3600, created: new Date().toISOString() });
    expect(auth.token()).toBe('new-token');
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!).token).toBe('new-token');
  });
  it('ne crée aucune session lors d’un mauvais login', () => {
    auth.login({ email: 'a@example.test', password: 'bad' }).subscribe({ error: () => {} });
    backend
      .expectOne('/api/Users/login?include=user')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('refuse une réponse de login sans token valide', () => {
    let failed = false;
    auth.login({ email: 'a@example.test', password: '1234' }).subscribe({
      error: () => {
        failed = true;
      },
    });
    backend
      .expectOne('/api/Users/login?include=user')
      .flush({ ttl: 3600, created: new Date().toISOString() });
    expect(failed).toBe(true);
    expect(auth.isAuthenticated()).toBe(false);
  });
  it('ajoute le jeton opaque uniquement aux requêtes de l’API', () => {
    auth.session.set(session());
    http.delete('/api/personnes/1').subscribe();
    const req = backend.expectOne('/api/personnes/1');
    expect(req.request.headers.get('Authorization')).toBe('opaque-token');
    req.flush(null);
    http.get('https://other.test/api/personnes').subscribe();
    const foreign = backend.expectOne('https://other.test/api/personnes');
    expect(foreign.request.headers.has('Authorization')).toBe(false);
    foreign.flush([]);
  });
  it('ne transmet pas le token au login ni à un préfixe voisin', () => {
    auth.session.set(session());
    http.post('/api/Users/login', {}).subscribe();
    const login = backend.expectOne('/api/Users/login');
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush({});
    http.get('/api-evil/personnes').subscribe();
    const foreign = backend.expectOne('/api-evil/personnes');
    expect(foreign.request.headers.has('Authorization')).toBe(false);
    foreign.flush([]);
  });
  it('déconnecte et avertit lorsque l’API refuse un token', () => {
    auth.session.set(session());
    http.delete('/api/personnes/1').subscribe({ error: () => {} });
    backend.expectOne('/api/personnes/1').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(TestBed.inject(NotificationService).messages()[0].message).toContain('expiré');
  });
  it('lit une session expirée sans effet de bord puis permet son nettoyage explicite', () => {
    auth.session.set({ ...session(), expiresAt: Date.now() - 1 });
    localStorage.setItem(SESSION_KEY, 'old');
    const value = auth.session();
    const status = computed(() => auth.isAuthenticated());
    expect(status()).toBe(false);
    expect(auth.token()).toBeNull();
    expect(auth.session()).toBe(value);
    expect(localStorage.getItem(SESSION_KEY)).toBe('old');
    auth.clearExpiredSession();
    expect(auth.session()).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
  it('redirige le visiteur d’une route protégée vers le login avec retour', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/cvs/1/supprimer' } as RouterStateSnapshot),
    );
    expect(TestBed.inject(Router).serializeUrl(result as never)).toContain('/connexion?returnUrl=');
  });
  it('autorise la route protégée pour un compte connecté', () => {
    auth.session.set(session());
    expect(
      TestBed.runInInjectionContext(() =>
        authGuard({} as ActivatedRouteSnapshot, { url: '/cvs/1/supprimer' } as RouterStateSnapshot),
      ),
    ).toBe(true);
  });
  it('interdit le login à une personne déjà connectée', () => {
    auth.session.set(session());
    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(TestBed.inject(Router).serializeUrl(result as never)).toBe('/cvs');
  });
  it('autorise le login à un visiteur', () => {
    expect(
      TestBed.runInInjectionContext(() =>
        guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      ),
    ).toBe(true);
  });
  it('le guard protégé nettoie une session expirée avant de rediriger', () => {
    auth.session.set({ ...session(), expiresAt: Date.now() - 1 });
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/cvs/1/supprimer' } as RouterStateSnapshot),
    );
    expect(TestBed.inject(Router).serializeUrl(result as never)).toContain('/connexion');
    expect(auth.session()).toBeNull();
  });
  it('le guest guard nettoie une session expirée et autorise le login', () => {
    auth.session.set({ ...session(), expiresAt: Date.now() - 1 });
    expect(
      TestBed.runInInjectionContext(() =>
        guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      ),
    ).toBe(true);
    expect(auth.session()).toBeNull();
  });
  it('l’intercepteur nettoie un token expiré sans l’envoyer à l’API', () => {
    auth.session.set({ ...session(), expiresAt: Date.now() - 1 });
    http.get('/api/personnes').subscribe();
    const req = backend.expectOne('/api/personnes');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(auth.session()).toBeNull();
    req.flush([]);
  });
  it('efface uniquement sa propre session à la déconnexion', () => {
    auth.session.set(session());
    localStorage.setItem(SESSION_KEY, 'session');
    localStorage.setItem('other-app', 'keep');
    auth.logout();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(localStorage.getItem('other-app')).toBe('keep');
  });
});
