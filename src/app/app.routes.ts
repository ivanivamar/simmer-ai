import { Routes } from '@angular/router';
import { ownerGuard, signedOutGuard } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: 'entrar',
    title: 'Entrar · Simmer AI',
    canMatch: [signedOutGuard],
    loadComponent: () => import('./features/auth/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: '',
    canMatch: [ownerGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recetas' },
      {
        path: 'recetas',
        title: 'Recetas · Simmer AI',
        loadComponent: () => import('./features/recipes/recipes-page').then((m) => m.RecipesPage),
      },
      {
        path: 'despensa',
        title: 'Despensa · Simmer AI',
        loadComponent: () => import('./features/pantry/pantry-page').then((m) => m.PantryPage),
      },
      {
        path: 'despensa/compra',
        title: 'Compra · Simmer AI',
        loadComponent: () =>
          import('./features/shopping/shopping-page').then((m) => m.ShoppingPage),
      },
      {
        path: 'semana',
        title: 'Semana · Simmer AI',
        loadComponent: () => import('./features/planner/planner-page').then((m) => m.PlannerPage),
      },
      { path: '**', redirectTo: 'recetas' },
    ],
  },
  { path: '**', redirectTo: 'entrar' },
];
