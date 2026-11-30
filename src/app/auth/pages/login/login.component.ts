import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import {
  blacklistedEmailValidator,
  BLACKLISTED_EMAILS,
} from '../../validators/blacklisted-email.validator';
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly demo = environment.demo;
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        blacklistedEmailValidator(BLACKLISTED_EMAILS),
      ],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4)],
    }),
  });
  invalid(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }
  submit(): void {
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.auth
      .login(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const target = this.route.snapshot.queryParamMap.get('returnUrl') || '/cvs';
          // Seules les pages CV internes sont autorisées après connexion.
          const safeTarget = /^\/cvs(?:\/\d+(?:\/supprimer)?)?$/.test(target) ? target : '/cvs';
          void this.router.navigateByUrl(safeTarget);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 401
              ? 'E-mail ou mot de passe incorrect.'
              : 'Connexion impossible. Vérifiez votre connexion puis réessayez.',
          );
        },
      });
  }
}
