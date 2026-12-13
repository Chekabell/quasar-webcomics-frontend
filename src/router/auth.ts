import type {
  RouteLocationNormalized,
  NavigationGuardNext,
} from 'vue-router';
import { hasAuthSession } from 'src/shared/auth/session';

export default function authMiddleware(
  to: RouteLocationNormalized,
  _from: RouteLocationNormalized,
  next: NavigationGuardNext,
) {
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  // Access мог истечь, пока refresh ещё жив: initialize обновит пару токенов.
  if (requiresAuth && !hasAuthSession()) {
    return next({
      name: 'auth',
      query: { redirect: to.fullPath },
    });
  }

  return next();
}
