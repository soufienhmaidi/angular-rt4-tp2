import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginComponent } from './login.component';
import { API_BASE_URL } from '../../../core/api.config';

describe('Formulaire de connexion', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let backend: HttpTestingController;
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    backend = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });
  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });
  it('ne colore pas les champs vides non touchés et désactive Envoyer', () => {
    expect(fixture.nativeElement.querySelectorAll('input.invalid').length).toBe(0);
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#email-error').textContent.trim()).toBe('');
  });
  it('affiche une bordure et un message après avoir touché un e-mail vide', () => {
    component.form.controls.email.markAsTouched();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#email').classList.contains('invalid')).toBe(true);
    expect(fixture.nativeElement.querySelector('#email-error').textContent).toContain(
      'obligatoire',
    );
  });
  it('signale un format e-mail invalide après modification', () => {
    component.form.controls.email.setValue('incorrect');
    component.form.controls.email.markAsDirty();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#email-error').textContent).toContain('valide');
  });
  it('signale un e-mail blacklisté', () => {
    component.form.controls.email.setValue('spam@example.com');
    component.form.controls.email.markAsTouched();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#email-error').textContent).toContain(
      'pas autorisée',
    );
  });
  it('exige un mot de passe de quatre caractères minimum', () => {
    component.form.setValue({ email: 'a@example.test', password: '123' });
    expect(component.form.invalid).toBe(true);
    component.form.controls.password.setValue('1234');
    fixture.detectChanges();
    expect(component.form.valid).toBe(true);
    expect(fixture.nativeElement.querySelector('button[type=submit]').disabled).toBe(false);
  });
  it('n’envoie aucune requête si le formulaire est invalide', () => {
    component.submit();
    backend.expectNone('/api/Users/login?include=user');
  });
  it('affiche une erreur compréhensible si le login est refusé', () => {
    component.form.setValue({ email: 'a@example.test', password: '1234' });
    component.submit();
    backend
      .expectOne('/api/Users/login?include=user')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('incorrect');
    expect(component.busy()).toBe(false);
  });
  it('n’envoie pas deux logins et redirige après succès', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    component.form.setValue({ email: 'a@example.test', password: '1234' });
    component.submit();
    component.submit();
    const req = backend.expectOne('/api/Users/login?include=user');
    req.flush({ id: 'token', ttl: 3600, created: new Date().toISOString() });
    expect(navigate).toHaveBeenCalledWith('/cvs');
  });
});
