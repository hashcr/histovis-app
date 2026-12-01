import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonSegment,
  IonSegmentButton,
  IonSearchbar,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonButton,
  IonIcon,
  IonSpinner,
  IonText,
  IonNote,
  IonModal,
  IonInput,
  IonToggle,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  peopleOutline,
  personAddOutline,
  personCircleOutline,
  cloudUploadOutline,
  downloadOutline,
  refreshOutline,
  chevronBackOutline,
  chevronForwardOutline,
  closeOutline,
  closeCircleOutline,
  copyOutline,
  keyOutline,
  checkmarkCircleOutline,
  alertCircleOutline,
  documentTextOutline,
  createOutline,
} from 'ionicons/icons';
import { AuthService } from 'src/app/core/auth/auth.service';
import {
  AdminUser,
  BatchUploadResponse,
} from 'src/app/core/models/user.model';
import { NotificationService } from 'src/app/core/services/notifications/notification.service';
import { UserAdminService } from 'src/app/core/services/users/user-admin.service';

@Component({
  selector: 'app-users',
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonSegment,
    IonSegmentButton,
    IonSearchbar,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonButton,
    IonIcon,
    IonSpinner,
    IonText,
    IonNote,
    IonModal,
    IonInput,
    IonToggle,
    IonSelect,
    IonSelectOption,
  ],
})
export class UsersPage implements OnInit {
  @ViewChild('csvFileInput') csvFileInputRef?: ElementRef<HTMLInputElement>;

  private fb = inject(FormBuilder);
  private userService = inject(UserAdminService);
  private auth = inject(AuthService);
  private notifications = inject(NotificationService);
  private router = inject(Router);

  // ── Filter, Search & Pagination State ───────────────────────────────────────
  activeFilter = signal<'active' | 'inactive'>('active');
  searchQuery = signal('');
  page = signal(0);
  pageSize = signal(10);

  users = signal<AdminUser[]>([]);
  totalElements = signal(0);
  totalPages = signal(0);
  isLoading = signal(false);

  currentUsername = computed(() => this.auth.user()?.username?.toLowerCase() ?? '');

  rangeStart = computed(() => {
    if (this.totalElements() === 0) return 0;
    return this.page() * this.pageSize() + 1;
  });

  rangeEnd = computed(() => {
    if (this.totalElements() === 0) return 0;
    return Math.min((this.page() + 1) * this.pageSize(), this.totalElements());
  });

  // ── Add User Modal State ────────────────────────────────────────────────────
  isAddModalOpen = signal(false);
  isSubmittingAdd = signal(false);
  addEmailPreview = signal('');

  addForm = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.email]],
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    isAdmin: [false],
    isActive: [true],
  });

  addDefaultPassword = computed(() => {
    const email = this.addEmailPreview().trim();
    if (!email) return '';
    return this.userService.getDefaultPasswordPreview(email);
  });

  // ── Edit User & Reset Password Modal State ──────────────────────────────────
  isEditModalOpen = signal(false);
  selectedUser = signal<AdminUser | null>(null);
  isSubmittingEdit = signal(false);
  confirmingReset = signal(false);
  isResettingPassword = signal(false);
  resetPasswordResult = signal<string | null>(null);
  editEmailPreview = signal('');

  editForm = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.email]],
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    isAdmin: [false],
    isActive: [true],
  });

  isSelfSelected = computed(() => {
    const sel = this.selectedUser();
    if (!sel) return false;
    return sel.username.toLowerCase() === this.currentUsername();
  });

  editDefaultPassword = computed(() => {
    const email = this.editEmailPreview().trim() || this.selectedUser()?.username || '';
    if (!email) return '';
    return this.userService.getDefaultPasswordPreview(email);
  });

  // ── Batch CSV Upload Modal State ────────────────────────────────────────────
  isBatchModalOpen = signal(false);
  selectedCsvFile = signal<File | null>(null);
  isCsvDragOver = signal(false);
  isUploadingBatch = signal(false);
  batchResult = signal<BatchUploadResponse | null>(null);

  constructor() {
    addIcons({
      peopleOutline,
      personAddOutline,
      personCircleOutline,
      cloudUploadOutline,
      downloadOutline,
      refreshOutline,
      chevronBackOutline,
      chevronForwardOutline,
      closeOutline,
      closeCircleOutline,
      copyOutline,
      keyOutline,
      checkmarkCircleOutline,
      alertCircleOutline,
      documentTextOutline,
      createOutline,
    });

    this.addForm.controls.username.valueChanges.subscribe((val) => {
      this.addEmailPreview.set(val ?? '');
    });

    this.editForm.controls.username.valueChanges.subscribe((val) => {
      this.editEmailPreview.set(val ?? '');
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  // ── List, Filter, Search & Pagination ───────────────────────────────────────

  loadUsers(): void {
    this.isLoading.set(true);
    this.userService
      .listUsers({
        active: this.activeFilter() === 'active',
        search: this.searchQuery(),
        page: this.page(),
        size: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.users);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          // If current page became empty after moving a user between active/inactive, step back a page
          if (res.users.length === 0 && res.totalElements > 0 && this.page() > 0) {
            this.page.set(Math.max(0, res.totalPages - 1));
            this.loadUsers();
            return;
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.notifications.showError(err?.error?.message || 'Failed to load users.');
        },
      });
  }

  onFilterChange(event: CustomEvent): void {
    const value = event.detail.value as 'active' | 'inactive';
    if (value && value !== this.activeFilter()) {
      this.activeFilter.set(value);
      this.page.set(0);
      this.loadUsers();
    }
  }

  onSearchInput(event: CustomEvent): void {
    const query = (event.detail.value ?? '').toString();
    this.searchQuery.set(query);
    this.page.set(0);
    this.loadUsers();
  }

  onSearchClear(): void {
    if (this.searchQuery() !== '') {
      this.searchQuery.set('');
      this.page.set(0);
      this.loadUsers();
    }
  }

  onPageSizeChange(event: CustomEvent): void {
    const newSize = Number(event.detail.value) || 10;
    if (newSize !== this.pageSize()) {
      this.pageSize.set(newSize);
      this.page.set(0);
      this.loadUsers();
    }
  }

  prevPage(): void {
    if (this.page() > 0) {
      this.page.update((p) => p - 1);
      this.loadUsers();
    }
  }

  nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.loadUsers();
    }
  }

  // ── Add User Modal ──────────────────────────────────────────────────────────

  openAddModal(): void {
    this.addForm.reset({
      username: '',
      firstName: '',
      lastName: '',
      isAdmin: false,
      isActive: true,
    });
    this.addEmailPreview.set('');
    this.isAddModalOpen.set(true);
  }

  closeAddModal(): void {
    this.isAddModalOpen.set(false);
  }

  onSubmitAdd(): void {
    if (this.addForm.invalid || this.isSubmittingAdd()) {
      this.addForm.markAllAsTouched();
      return;
    }

    const raw = this.addForm.getRawValue();
    const payload = {
      username: raw.username.trim().toLowerCase(),
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      isAdmin: raw.isAdmin,
      isActive: raw.isActive,
    };

    this.isSubmittingAdd.set(true);
    this.userService.createUser(payload).subscribe({
      next: (created) => {
        this.isSubmittingAdd.set(false);
        this.isAddModalOpen.set(false);
        const defaultPwd = this.userService.getDefaultPasswordPreview(created.username);
        this.notifications.showSuccess(
          `Created user ${created.username} (default password: ${defaultPwd})`
        );
        this.loadUsers();
      },
      error: (err) => {
        this.isSubmittingAdd.set(false);
        this.notifications.showError(err?.error?.message || 'Could not create user.');
      },
    });
  }

  // ── Edit User & Reset Password Modal ────────────────────────────────────────

  openEditModal(user: AdminUser): void {
    this.selectedUser.set(user);
    this.confirmingReset.set(false);
    this.resetPasswordResult.set(null);
    this.editForm.reset({
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      isAdmin: user.isAdmin,
      isActive: user.isActive,
    });
    this.editEmailPreview.set(user.username);

    if (user.username.toLowerCase() === this.currentUsername()) {
      this.editForm.controls.isAdmin.disable();
      this.editForm.controls.isActive.disable();
    } else {
      this.editForm.controls.isAdmin.enable();
      this.editForm.controls.isActive.enable();
    }

    this.isEditModalOpen.set(true);
  }

  closeEditModal(): void {
    this.isEditModalOpen.set(false);
    this.confirmingReset.set(false);
  }

  onSubmitEdit(): void {
    const target = this.selectedUser();
    if (!target || this.editForm.invalid || this.isSubmittingEdit()) {
      this.editForm.markAllAsTouched();
      return;
    }

    const raw = this.editForm.getRawValue();
    const wasSelf = this.isSelfSelected();
    const previousEmail = target.username.toLowerCase();

    const payload = {
      username: raw.username.trim().toLowerCase(),
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      isAdmin: wasSelf ? true : raw.isAdmin,
      isActive: wasSelf ? true : raw.isActive,
    };

    this.isSubmittingEdit.set(true);
    this.userService.updateUser(target.id, payload).subscribe({
      next: (updated) => {
        this.isSubmittingEdit.set(false);
        this.selectedUser.set(updated);

        if (wasSelf) {
          const current = this.auth.user();
          if (current && updated.username.toLowerCase() !== previousEmail) {
            this.isEditModalOpen.set(false);
            this.notifications.showSuccess(
              'Your email address was updated. Please sign in again with your new email.'
            );
            this.auth.logout();
            this.router.navigateByUrl('/login', { replaceUrl: true });
            return;
          }
          if (current) {
            this.auth.login({
              ...current,
              firstName: updated.firstName,
              lastName: updated.lastName,
            });
          }
        }

        this.isEditModalOpen.set(false);
        this.notifications.showSuccess(`Updated ${updated.username}.`);
        this.loadUsers();
      },
      error: (err) => {
        this.isSubmittingEdit.set(false);
        this.notifications.showError(err?.error?.message || 'Failed to update user.');
      },
    });
  }

  promptResetPassword(): void {
    this.confirmingReset.set(true);
    this.resetPasswordResult.set(null);
  }

  cancelResetPassword(): void {
    this.confirmingReset.set(false);
  }

  confirmResetPassword(): void {
    const target = this.selectedUser();
    if (!target || this.isResettingPassword()) return;

    this.isResettingPassword.set(true);
    this.userService.resetPassword(target.id).subscribe({
      next: (updated) => {
        this.isResettingPassword.set(false);
        this.confirmingReset.set(false);
        this.selectedUser.set(updated);
        const defaultPwd = this.userService.getDefaultPasswordPreview(updated.username);
        this.resetPasswordResult.set(defaultPwd);
        this.notifications.showSuccess(`Password reset to default for ${updated.username}.`);
        this.loadUsers();
      },
      error: (err) => {
        this.isResettingPassword.set(false);
        this.notifications.showError(err?.error?.message || 'Failed to reset password.');
      },
    });
  }

  // ── Batch CSV Upload Modal ──────────────────────────────────────────────────

  openBatchModal(): void {
    this.selectedCsvFile.set(null);
    this.batchResult.set(null);
    this.isCsvDragOver.set(false);
    this.isBatchModalOpen.set(true);
  }

  closeBatchModal(): void {
    this.isBatchModalOpen.set(false);
  }

  onCsvDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isCsvDragOver.set(true);
  }

  onCsvDragLeave(): void {
    this.isCsvDragOver.set(false);
  }

  onCsvDrop(event: DragEvent): void {
    event.preventDefault();
    this.isCsvDragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.selectCsvFile(file);
  }

  onCsvFileChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.selectCsvFile(file);
  }

  clearCsvFile(event: Event): void {
    event.stopPropagation();
    this.selectedCsvFile.set(null);
    this.batchResult.set(null);
    if (this.csvFileInputRef?.nativeElement) {
      this.csvFileInputRef.nativeElement.value = '';
    }
  }

  private selectCsvFile(file: File): void {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      this.notifications.showError('Please select a .csv file.');
      return;
    }
    this.selectedCsvFile.set(file);
    this.batchResult.set(null);
  }

  onUploadBatch(): void {
    const file = this.selectedCsvFile();
    if (!file || this.isUploadingBatch()) return;

    this.isUploadingBatch.set(true);
    this.userService.uploadCsvBatch(file).subscribe({
      next: (res) => {
        this.isUploadingBatch.set(false);
        this.batchResult.set(res);
        if (res.createdCount > 0) {
          this.notifications.showSuccess(
            `Imported ${res.createdCount} user${res.createdCount === 1 ? '' : 's'} with default passwords.`
          );
          this.loadUsers();
        } else if (res.errorCount > 0) {
          this.notifications.showError(
            `Batch completed with ${res.errorCount} error${res.errorCount === 1 ? '' : 's'}.`
          );
        } else {
          this.notifications.showSuccess('Batch processed (no new users created).');
        }
      },
      error: (err) => {
        this.isUploadingBatch.set(false);
        this.notifications.showError(err?.error?.message || 'Failed to upload CSV file.');
      },
    });
  }

  downloadCsvTemplate(): void {
    const csv = [
      'email,firstName,lastName,isAdmin',
      'maria.gomez@ucr.ac.cr,Maria,Gomez,false',
      'carlos.rojas@ucr.ac.cr,Carlos,Rojas,false',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'histovis_users_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ── Clipboard & Formatting Helpers ──────────────────────────────────────────

  async copyText(value: string, label = 'Password'): Promise<void> {
    if (!value) return;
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
      await this.notifications.showSuccess(`${label} copied to clipboard`);
    } catch {
      await this.notifications.showError('Unable to copy automatically.');
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  getRowBadgeColor(status: 'CREATED' | 'SKIPPED' | 'ERROR'): string {
    if (status === 'CREATED') return 'success';
    if (status === 'SKIPPED') return 'warning';
    return 'danger';
  }
}
