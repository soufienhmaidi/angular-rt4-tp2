import { Routes } from '@angular/router';
import { authGuard } from './auth/guards/auth.guard';
import { guestGuard } from './auth/guards/guest.guard';
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
    title: 'CvTech — Les talents ont une histoire',
  },
  {
    path: 'cvs',
    loadComponent: () =>
      import('./cv/pages/cv-list/cv-list.component').then((m) => m.CvListComponent),
    title: 'Les CV — CvTech',
  },
  {
    path: 'cvs/:id/supprimer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./cv/pages/cv-detail/cv-detail.component').then((m) => m.CvDetailComponent),
    title: 'Supprimer un CV — CvTech',
  },
  {
    path: 'cvs/:id',
    loadComponent: () =>
      import('./cv/pages/cv-detail/cv-detail.component').then((m) => m.CvDetailComponent),
    title: 'Détail du CV — CvTech',
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Connexion — CvTech',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./shared/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Page introuvable — CvTech',
  },
];
