import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    router.navigateByUrl('/logout', { replaceUrl: true });
    return false;
  }

  if (auth.user()?.mustChangePassword && !state.url.startsWith('/profile')) {
    router.navigateByUrl('/profile', { replaceUrl: true });
    return false;
  }

  return true;
};
