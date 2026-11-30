import { TestBed, ComponentFixture } from '@angular/core/testing';
import { AvatarComponent } from './avatar.component';

describe('Avatar : image du CV et initiales de secours', () => {
  let fixture: ComponentFixture<AvatarComponent>;
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AvatarComponent] }).compileComponents();
    fixture = TestBed.createComponent(AvatarComponent);
    fixture.componentRef.setInput('firstname', 'Inès');
    fixture.componentRef.setInput('name', 'Mansour');
  });
  it('montre les initiales si path est vide', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('IM');
  });
  it('affiche l’image et un texte alternatif si path est une URL valide', () => {
    fixture.componentRef.setInput('path', 'https://photos.example.test/ines.jpg');
    fixture.detectChanges();
    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(image.getAttribute('src')).toBe('https://photos.example.test/ines.jpg');
    expect(image.alt).toBe('Portrait de Inès Mansour');
  });
  it('revient aux initiales si le chargement de l’image échoue', () => {
    fixture.componentRef.setInput('path', '/assets/manquante.jpg');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('IM');
  });
  it('essaie une nouvelle image lorsque path change après une erreur', () => {
    fixture.componentRef.setInput('path', '/assets/manquante.jpg');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    fixture.componentRef.setInput('path', '/assets/autre.jpg');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe(
      '/assets/autre.jpg',
    );
  });
  it('utilise les initiales pour un pseudo-protocole non pris en charge', () => {
    fixture.componentRef.setInput('path', 'javascript:alert(1)');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('IM');
  });
  it('accepte un chemin relatif et le grand format du détail', () => {
    fixture.componentRef.setInput('path', 'assets/photo.jpg');
    fixture.componentRef.setInput('large', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('assets/photo.jpg');
    expect(fixture.nativeElement.querySelector('.avatar-large')).not.toBeNull();
  });
});
