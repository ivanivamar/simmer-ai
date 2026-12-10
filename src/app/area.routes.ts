import { Routes } from '@angular/router';

/**
 * Rutas de la zona con sesión. Se montan en la raíz para la app y en
 * /dev/app para la zona de desarrollo con datos ficticios.
 */
export const AREA_ROUTES: Routes = [
  {
    path: 'nueva',
    title: 'Nueva receta · Simmer AI',
    loadComponent: () => import('./features/generate/generate-page').then((m) => m.GeneratePage),
  },
  {
    path: 'recetas/:id',
    title: 'Receta · Simmer AI',
    loadComponent: () => import('./features/recipe/recipe-page').then((m) => m.RecipePage),
  },
  {
    path: '',
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recetas' },
      {
        path: 'recetas',
        title: 'Recetas · Simmer AI',
        data: { promptInPage: true },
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
        data: { wide: true },
        loadComponent: () => import('./features/planner/planner-page').then((m) => m.PlannerPage),
      },
      { path: '**', redirectTo: 'recetas' },
    ],
  },
];
