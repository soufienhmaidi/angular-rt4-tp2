import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CvDetailComponent } from './cv-detail.component';
import { AuthService } from '../../../auth/services/auth.service';
import { API_BASE_URL } from '../../../core/api.config';
import { FAKE_CVS } from '../../data/fake-cvs';
describe('Page détail : navigation après suppression', () => {
  let fixture: ComponentFixture<CvDetailComponent>;
  let backend: HttpTestingController;
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CvDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '1' })) } },
      ],
    }).compileComponents();
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CvDetailComponent);
    backend.expectOne('/api/personnes/1').flush({ ...FAKE_CVS[0], id: 1 });
    fixture.detectChanges();
  });
  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });
  it('montre les informations du CV et un bouton de suppression', () => {
    expect(fixture.nativeElement.textContent).toContain('Mansour');
    expect(fixture.nativeElement.textContent).toContain('CIN');
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('Se connecter');
  });
  it('redirige vers le login sans DELETE pour un visiteur', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.remove();
    expect(navigate).toHaveBeenCalledWith(['/connexion'], {
      queryParams: { returnUrl: '/cvs/1/supprimer' },
    });
    backend.expectNone('/api/personnes/1');
  });
  it('retourne à la liste après un DELETE réussi', () => {
    TestBed.inject(AuthService).session.set({
      token: 'token',
      email: 'a@example.test',
      expiresAt: Date.now() + 60000,
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.remove();
    const req = backend.expectOne('/api/personnes/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    expect(navigate).toHaveBeenCalledWith(['/cvs']);
  });
  it('reste sur le détail si la suppression échoue', () => {
    TestBed.inject(AuthService).session.set({
      token: 'token',
      email: 'a@example.test',
      expiresAt: Date.now() + 60000,
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.remove();
    backend.expectOne('/api/personnes/1').flush({}, { status: 500, statusText: 'Server Error' });
    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.componentInstance.record()).not.toBeNull();
    expect(fixture.componentInstance.error()).toContain('pas été supprimé');
  });
});
