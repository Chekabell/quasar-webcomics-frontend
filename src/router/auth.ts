import type {
  RouteLocationNormalized,
  NavigationGuardNext,
} from 'vue-router';

export default function authMiddleware(
  to: RouteLocationNormalized,
  _from: RouteLocationNormalized,
  next: NavigationGuardNext,
) {
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  if (requiresAuth && !localStorage.getItem('authToken')) {
    return next({
      name: 'auth',
      query: { redirect: to.fullPath },
    });
  }

  return next();
}
