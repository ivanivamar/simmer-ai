import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PreferencesService } from '../../core/preferences/preferences-service';
import { PantryRepository } from '../../core/pantry/pantry-repository';
import { RecipesRepository } from '../../core/recipes/recipes-repository';
import { ConfirmHost } from '../../shared/confirm/confirm-host';
import { ToastHost } from '../../shared/toast/toast-host';
import { GenerationStore } from '../generate/generation-store';
import { KitchenStore } from '../pantry/kitchen-store';
import { PlansRepository } from '../../core/planner/plans-repository';
import { PlannerStore } from '../planner/planner-store';

/**
 * Todo lo que necesita sesión: las secciones (armazón) y las pantallas de la
 * IA y de receta. Aquí viven los servicios con datos del usuario, para que
 * Firestore no entre en la carga inicial y la generación en curso sobreviva
 * al cambiar de pantalla.
 */
@Component({
  selector: 'app-owner-area',
  imports: [RouterOutlet, ToastHost, ConfirmHost],
  template: `
    <router-outlet />
    <app-toast-host />
    <app-confirm-host />
  `,
  providers: [
    PreferencesService,
    RecipesRepository,
    PantryRepository,
    PlansRepository,
    KitchenStore,
    GenerationStore,
    PlannerStore,
  ],
})
export class OwnerArea {}
