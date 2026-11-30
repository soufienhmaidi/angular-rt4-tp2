import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
export function blacklistedEmailValidator(emails: readonly string[]): ValidatorFn {
  const blacklist = new Set(emails.map((email) => email.trim().toLowerCase()));
  return (control: AbstractControl): ValidationErrors | null => {
    const value = typeof control.value === 'string' ? control.value.trim().toLowerCase() : '';
    return blacklist.has(value) ? { blacklistedEmail: true } : null;
  };
}
export const BLACKLISTED_EMAILS = ['spam@example.com', 'blocked@example.com'];
