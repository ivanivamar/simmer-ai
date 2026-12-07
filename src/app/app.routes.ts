import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';
import { AREA_ROUTES } from './area.routes';
import { ownerGuard, signedOutGuard } from './core/auth/auth-guards';

/** Rutas solo para desarrollo; no existen en la versión publicada. */
const devRoutes: Routes = isDevMode()
  ? [
      {
        path: 'dev/componentes',
        title: 'Componentes · Simmer AI',
        loadComponent: () => import('./features/dev/catalog-page').then((m) => m.CatalogPage),
      },
      {
        // La app entera con sesión, datos e IA ficticios.
        path: 'dev/app',
        loadComponent: () => import('./features/dev/dev-area').then((m) => m.DevArea),
        children: AREA_ROUTES,
      },
    ]
  : [];

export const routes: Routes = [
  ...devRoutes,
  {
    path: 'entrar',
    title: 'Entrar · Simmer AI',
    canMatch: [signedOutGuard],
    loadComponent: () => import('./features/auth/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: '',
    canMatch: [ownerGuard],
    loadComponent: () => import('./features/owner/owner-area').then((m) => m.OwnerArea),
    children: AREA_ROUTES,
  },
  { path: '**', redirectTo: 'entrar' },
];
