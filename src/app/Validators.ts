import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';

// confirm password validator
export function confirmPasswordValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirm_password')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

// Bangladeshi phone number validator
export function bdPhoneValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value;
  // accepts 01XXXXXXXXX or +8801XXXXXXXXX
  const bdPhoneRegex = /^(?:\+?88)?01[3-9]\d{8}$/;
  return value && !bdPhoneRegex.test(value) ? { invalidPhone: true } : null;
}
