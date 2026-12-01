import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const loginAuthGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    const target = auth.user()?.mustChangePassword ? '/profile' : '/home';
    router.navigateByUrl(target, { replaceUrl: true });
    return false;
  }

  return true;
};
