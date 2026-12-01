import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('src/shared/layouts/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('src/features/comics/pages/HomePage.vue'),
      },
      {
        path: 'catalog',
        name: 'catalog',
        component: () => import('src/features/catalog/pages/CatalogPage.vue'),
      },
      {
        path: 'user',
        name: 'user',
        component: () => import('src/features/profile/pages/ProfilePage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: 'comics/:comicId',
        name: 'comic',
        component: () => import('src/features/comics/pages/ComicPage.vue'),
        props: true,
      },
      {
        path: 'comics/:comicId/edit',
        name: 'comic-edit',
        component: () => import('src/features/comics/pages/ComicEditPage.vue'),
        props: true,
        meta: { requiresAuth: true },
      },
      {
        path: 'comics/:comicId/chapters/:chapterId',
        name: 'chapter',
        component: () => import('src/features/reader/pages/ChapterPage.vue'),
        props:true,
      },
      {
        path: 'auth',
        name: 'auth',
        component: () => import('src/features/auth/pages/AuthPage.vue'),
      },
      {
        path: 'register',
        name: 'register',
        component: () => import('src/features/auth/pages/RegisterPage.vue'),
      },
      {
        path: 'writer/add-comics',
        name: 'adding-comics',
        component: () => import('src/features/comics/pages/AddComicPage.vue'),
        meta: { requiresAuth: true },
      },
    ],
  },
];

export default routes;
