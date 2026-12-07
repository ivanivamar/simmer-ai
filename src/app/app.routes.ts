import { Routes } from '@angular/router';

export const routes: Routes = [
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
    loadComponent: () => import('./features/shopping/shopping-page').then((m) => m.ShoppingPage),
  },
  {
    path: 'semana',
    title: 'Semana · Simmer AI',
    loadComponent: () => import('./features/planner/planner-page').then((m) => m.PlannerPage),
  },
  { path: '**', redirectTo: 'recetas' },
];
