import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '../core/api.config';
import { NotificationService } from '../core/notification.service';
import { AuthService } from '../auth/services/auth.service';
import { CvService } from './services/cv.service';
import { FAKE_CVS } from './data/fake-cvs';
import { Cv, CvResult } from './models/cv';
describe('CV : API, secours et suppression', () => {
  let service: CvService;
  let backend: HttpTestingController;
  let auth: AuthService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    service = TestBed.inject(CvService);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });
  afterEach(() => backend.verify());
  const login = () =>
    auth.session.set({ token: 'token', email: 'a@example.test', expiresAt: Date.now() + 60000 });
  it('lit la liste depuis le bon endpoint du Swagger', () => {
    let value: CvResult<Cv[]> | undefined;
    service.list().subscribe((v) => (value = v));
    const req = backend.expectOne('/api/personnes');
    expect(req.request.method).toBe('GET');
    req.flush([{ ...FAKE_CVS[0], id: 1 }]);
    expect(value!.source).toBe('api');
    expect(value!.data[0].id).toBe(1);
  });
  it('conserve une vraie liste vide sans la remplacer par FakeCvs', () => {
    let count = -1;
    service.list().subscribe((v) => (count = v.data.length));
    backend.expectOne('/api/personnes').flush([]);
    expect(count).toBe(0);
  });
  it('affiche FakeCvs et un toast si la liste API échoue', () => {
    let value: CvResult<Cv[]> | undefined;
    service.list().subscribe((v) => (value = v));
    backend.expectOne('/api/personnes').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(value!.source).toBe('fallback');
    expect(value!.data.length).toBe(3);
    expect(TestBed.inject(NotificationService).messages().length).toBe(1);
  });
  it('récupère les détails depuis l’API', () => {
    let value: CvResult<Cv> | undefined;
    service.detail(1).subscribe((v) => (value = v));
    backend.expectOne('/api/personnes/1').flush({ ...FAKE_CVS[0], id: 1 });
    expect(value!.source).toBe('api');
  });
  it('affiche le détail fictif correspondant avec un toast si l’API échoue', () => {
    let value: CvResult<Cv> | undefined;
    service.detail(900001).subscribe((v) => (value = v));
    backend
      .expectOne('/api/personnes/900001')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    expect(value!.source).toBe('fallback');
    expect(value!.data.id).toBe(900001);
    expect(TestBed.inject(NotificationService).messages().length).toBe(1);
  });
  it('ne remplace pas un id inconnu par le CV d’une autre personne', () => {
    let failed = false;
    service.detail(999).subscribe({ error: () => (failed = true) });
    backend.expectOne('/api/personnes/999').flush({}, { status: 404, statusText: 'Not Found' });
    expect(failed).toBe(true);
    expect(TestBed.inject(NotificationService).messages()).toEqual([]);
  });
  it('conserve le secours sur 404 pour un identifiant fictif connu', () => {
    let value: CvResult<Cv> | undefined;
    service.detail(900001).subscribe((v) => (value = v));
    backend.expectOne('/api/personnes/900001').flush({}, { status: 404, statusText: 'Not Found' });
    expect(value!.source).toBe('fallback');
    expect(value!.data.id).toBe(900001);
    expect(TestBed.inject(NotificationService).messages()).toHaveLength(1);
  });
  it('refuse une suppression sans connexion, sans envoyer de DELETE', () => {
    let failed = false;
    service
      .remove({ data: FAKE_CVS[0], source: 'api' })
      .subscribe({ error: () => (failed = true) });
    expect(failed).toBe(true);
    backend.expectNone('/api/personnes/900001');
  });
  it('supprime un CV API par DELETE après connexion', () => {
    login();
    service.remove({ data: { ...FAKE_CVS[0], id: 1 }, source: 'api' }).subscribe();
    const req = backend.expectOne('/api/personnes/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
  it('conserve l’erreur de suppression et affiche un toast', () => {
    login();
    let failed = false;
    service
      .remove({ data: { ...FAKE_CVS[0], id: 1 }, source: 'api' })
      .subscribe({ error: () => (failed = true) });
    backend.expectOne('/api/personnes/1').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(failed).toBe(true);
    expect(TestBed.inject(NotificationService).messages()[0].message).toContain('droit');
  });
  it('supprime un CV fictif uniquement en mémoire sans toucher l’API', () => {
    login();
    service.remove({ data: FAKE_CVS[0], source: 'fallback' }).subscribe();
    backend.expectNone('/api/personnes/900001');
    let ids: number[] = [];
    service.list().subscribe((v) => (ids = v.data.map((cv) => cv.id)));
    backend.expectOne('/api/personnes').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(ids).not.toContain(900001);
  });
});
