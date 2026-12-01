export interface User {
  username: string;
  firstName: string;
  lastName: string;
  token: string;
  isAdmin: boolean;
  mustChangePassword?: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  isAdmin: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface UserPageResponse {
  users: AdminUser[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CreateUserRequest {
  username: string;
  firstName: string;
  lastName: string;
  isAdmin: boolean;
  isActive?: boolean;
}

export interface UpdateUserRequest {
  username: string;
  firstName: string;
  lastName: string;
  isAdmin: boolean;
  isActive: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface BatchRowResult {
  row: number;
  username: string;
  status: 'CREATED' | 'SKIPPED' | 'ERROR';
  message: string;
}

export interface BatchUploadResponse {
  createdCount: number;
  skippedCount: number;
  errorCount: number;
  results: BatchRowResult[];
}
