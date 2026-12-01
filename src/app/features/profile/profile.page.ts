import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonMenuButton,
  IonNote,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  checkmarkCircleOutline,
  copyOutline,
  diceOutline,
  keyOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { AuthService } from 'src/app/core/auth/auth.service';
import { NotificationService } from 'src/app/core/services/notifications/notification.service';
import { UserAdminService } from 'src/app/core/services/users/user-admin.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonInput,
    IonInputPasswordToggle,
    IonButton,
    IonIcon,
    IonNote,
    IonBadge,
    IonSpinner,
    IonText,
  ],
})
export class ProfilePage {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private userAdminService = inject(UserAdminService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  user = computed(() => this.authService.user());
  mustChange = computed(() => !!this.authService.user()?.mustChangePassword);

  isSaving = signal(false);
  generatedPreview = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  form = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [ProfilePage.passwordsMatchValidator] }
  );

  constructor() {
    addIcons({
      alertCircleOutline,
      checkmarkCircleOutline,
      copyOutline,
      diceOutline,
      keyOutline,
      shieldCheckmarkOutline,
    });
  }

  static passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const next = group.get('newPassword')?.value;
    const confirm = group.get('confirmPassword')?.value;
    if (next && confirm && next !== confirm) {
      return { passwordMismatch: true };
    }
    return null;
  }

  generateRandomPassword(): void {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%&*?';
    const all = upper + lower + digits + symbols;

    const randomChar = (charset: string): string => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return charset[arr[0] % charset.length];
    };

    const chars = [
      randomChar(upper),
      randomChar(lower),
      randomChar(digits),
      randomChar(symbols),
    ];
    for (let i = chars.length; i < 14; i++) {
      chars.push(randomChar(all));
    }

    // Fisher-Yates shuffle
    for (let i = chars.length - 1; i > 0; i--) {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      const j = arr[0] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    const generated = chars.join('');
    this.form.patchValue({
      newPassword: generated,
      confirmPassword: generated,
    });
    this.form.controls.newPassword.markAsTouched();
    this.form.controls.confirmPassword.markAsTouched();
    this.generatedPreview.set(generated);
  }

  async copyNewPassword(): Promise<void> {
    const value = this.form.controls.newPassword.value;
    if (!value) {
      await this.notifications.showError('Generate or enter a new password first.');
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      await this.notifications.showSuccess('New password copied to clipboard.');
    } catch {
      await this.notifications.showError('Could not copy password to clipboard.');
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const wasForced = this.mustChange();
    const { currentPassword, newPassword } = this.form.getRawValue();

    const defaultPwd = this.userAdminService.getDefaultPasswordPreview(this.user()?.username ?? '');
    if (newPassword === defaultPwd) {
      this.errorMessage.set('New password cannot be your default password.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set(null);

    this.userAdminService.changePassword({ currentPassword, newPassword }).subscribe({
      next: async () => {
        this.isSaving.set(false);
        this.generatedPreview.set(null);
        this.form.reset();
        await this.notifications.showSuccess('Password updated successfully.');
        if (wasForced) {
          this.router.navigateByUrl('/home', { replaceUrl: true });
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.errorMessage.set(
          err?.error?.message || err?.error?.error || 'Failed to update password.'
        );
      },
    });
  }
}
