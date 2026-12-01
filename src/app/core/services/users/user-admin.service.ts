import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from 'src/app/core/auth/auth.service';
import { ApiService } from 'src/app/core/services/api/api.service';
import {
  AdminUser,
  BatchUploadResponse,
  ChangePasswordRequest,
  CreateUserRequest,
  UpdateUserRequest,
  UserPageResponse,
} from 'src/app/core/models/user.model';
import { LoginResponse } from 'src/app/features/login/login.service.types';

@Injectable({ providedIn: 'root' })
export class UserAdminService {
  private http = inject(HttpClient);
  private api = inject(ApiService).for(environment.authApiBaseUrl);
  private auth = inject(AuthService);

  changePassword(payload: ChangePasswordRequest): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse, ChangePasswordRequest>('change-password', payload)
      .pipe(tap((res) => this.auth.login(res.user)));
  }

  listUsers(params: {
    active?: boolean | null;
    search?: string;
    page?: number;
    size?: number;
  }): Observable<UserPageResponse> {
    const query: Record<string, string | number | boolean> = {
      page: params.page ?? 0,
      size: params.size ?? 10,
    };
    if (params.active !== null && params.active !== undefined) {
      query['active'] = params.active;
    }
    if (params.search && params.search.trim()) {
      query['search'] = params.search.trim();
    }
    return this.api.get<UserPageResponse>('users', query);
  }

  createUser(payload: CreateUserRequest): Observable<AdminUser> {
    return this.api.post<AdminUser, CreateUserRequest>('users', payload);
  }

  updateUser(id: number, payload: UpdateUserRequest): Observable<AdminUser> {
    return this.api.put<AdminUser, UpdateUserRequest>(`users/${id}`, payload);
  }

  resetPassword(id: number): Observable<AdminUser> {
    return this.api.post<AdminUser, Record<string, never>>(`users/${id}/reset-password`, {});
  }

  uploadCsvBatch(file: File): Observable<BatchUploadResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<BatchUploadResponse>(`${environment.authApiBaseUrl}/users/batch`, formData);
  }

  getDefaultPasswordPreview(email: string): string {
    const trimmed = (email || '').trim();
    const atIndex = trimmed.indexOf('@');
    const localPart = atIndex > 0 ? trimmed.substring(0, atIndex) : trimmed;
    return `${localPart}54321`;
  }
}
