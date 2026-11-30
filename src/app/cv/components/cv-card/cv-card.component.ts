import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cv } from '../../models/cv';
@Component({
  selector: 'app-cv-card',
  imports: [RouterLink],
  templateUrl: './cv-card.component.html',
})
export class CvCardComponent {
  readonly cv = input.required<Cv>();
  initials(): string {
    return `${this.cv().firstname?.charAt(0) || ''}${this.cv().name?.charAt(0) || ''}`.toUpperCase();
  }
}
