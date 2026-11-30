import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template:
    '<section class="empty-state"><p class="eyebrow">404</p><h1>Cette page est introuvable.</h1><a class="primary-button" routerLink="/cvs">Voir les CV</a></section>',
})
export class NotFoundComponent {}
