import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';

type AuthMode = 'signin' | 'signup';
type UserRole = 'LEARNER' | 'TRAINER';

export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

/** Optional phone validator — only runs when a value is present. */
function phoneValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value?.trim() ?? '';
  if (!value) return null; // optional — empty is fine
  // E.164-ish: optional leading +, then 7–15 digits
  return /^\+?[0-9]{7,15}$/.test(value) ? null : { phoneInvalid: true };
}

/** Custom validator — returns null when all rules pass, otherwise returns the checks map. */
function passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  const checks: PasswordChecks = {
    minLength:    value.length >= 8,
    hasUppercase: /[A-Z]/.test(value),
    hasLowercase: /[a-z]/.test(value),
    hasNumber:    /[0-9]/.test(value),
    hasSpecial:   /[!@#$%^&*()\-_=+\[\]{};:'",.<>/?\\|`~]/.test(value),
  };
  return Object.values(checks).every(Boolean) ? null : { passwordStrength: checks };
}

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss',
})
export class AuthComponent {
  mode: AuthMode = 'signin';
  selectedRole: UserRole = 'LEARNER';

  showSigninPassword = false;
  showSignupPassword = false;

  // ── Sign-in: template-driven (no strength check needed) ─────────────────
  signinEmail = '';
  signinPassword = '';

  // ── Sign-up: reactive form ────────────────────────────────────────────────
  signupForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.signupForm = this.fb.group({
      name:     ['', Validators.required],
      email:    ['', [Validators.required, Validators.email]],
      phone:    ['', phoneValidator],
      password: ['', [Validators.required, passwordStrengthValidator]],
    });
  }

  // Live checklist state — recomputed on every keystroke via getter
  get passwordChecks(): PasswordChecks {
    const value: string = this.signupForm.get('password')?.value ?? '';
    return {
      minLength:    value.length >= 8,
      hasUppercase: /[A-Z]/.test(value),
      hasLowercase: /[a-z]/.test(value),
      hasNumber:    /[0-9]/.test(value),
      hasSpecial:   /[!@#$%^&*()\-_=+\[\]{};:'",.<>/?\\|`~]/.test(value),
    };
  }

  /** Show the checklist only after the user has started typing */
  get showChecklist(): boolean {
    const ctrl = this.signupForm.get('password');
    return !!(ctrl?.dirty || ctrl?.touched);
  }

  get heading(): string {
    return this.mode === 'signin' ? 'Welcome back' : 'Create your account';
  }

  get subheading(): string {
    return this.mode === 'signin'
      ? 'Sign in to continue your workshops or upload new lectures.'
      : 'Join Seekho as a learner or start publishing workshops as a trainer.';
  }

  selectMode(mode: AuthMode): void {
    this.mode = mode;
  }

  selectRole(role: UserRole): void {
    this.selectedRole = role;
  }

  onSignIn(): void {
    // TODO: wire up backend auth
    console.log('Sign in', { email: this.signinEmail });
  }

  onSignUp(): void {
    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }
    // TODO: wire up backend auth
    console.log('Sign up', { ...this.signupForm.value, role: this.selectedRole });
  }
}
