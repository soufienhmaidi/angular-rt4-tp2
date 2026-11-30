import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cv } from '../../models/cv';
import { AvatarComponent } from '../../../shared/avatar/avatar.component';
@Component({
  selector: 'app-cv-card',
  imports: [RouterLink, AvatarComponent],
  templateUrl: './cv-card.component.html',
})
export class CvCardComponent {
  readonly cv = input.required<Cv>();
}
