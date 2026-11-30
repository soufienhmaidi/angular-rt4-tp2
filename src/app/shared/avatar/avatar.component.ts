import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styles: [
    `
      :host {
        display: inline-block;
      }
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: inherit;
      }
      .initials {
        text-transform: uppercase;
      }
    `,
  ],
})
export class AvatarComponent {
  readonly path = input<string | null | undefined>('');
  readonly firstname = input('');
  readonly name = input('');
  readonly large = input(false);
  private readonly failedPath = signal<string | null>(null);
  readonly imagePath = computed(() => {
    const path = this.path()?.trim() || '';
    // Autoriser les URL HTTP(S) et les chemins relatifs, pas les pseudo-protocoles.
    if (!path || (/^[a-z][a-z0-9+.-]*:/i.test(path) && !/^https?:\/\//i.test(path))) return null;
    return path;
  });
  readonly showImage = computed(() => !!this.imagePath() && this.failedPath() !== this.imagePath());
  readonly label = computed(() => `Portrait de ${this.firstname()} ${this.name()}`.trim());
  readonly initials = computed(
    () => `${this.firstname().charAt(0)}${this.name().charAt(0)}`.toUpperCase() || 'CV',
  );
  onImageError(): void {
    this.failedPath.set(this.imagePath());
  }
}
