import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AREA_BASE } from '../../core/layout/area-base';
import { KitchenStore } from './kitchen-store';

/**
 * Cabecera de Despensa y Compra: el título con su recuento y el selector que
 * cambia entre las dos listas (cada una es una ruta, para poder enlazarla).
 */
@Component({
  selector: 'app-kitchen-header',
  imports: [RouterLink],
  template: `
    <div class="title">
      <h1>{{ current() === 'pantry' ? 'Despensa' : 'Compra' }}</h1>
      <span class="count" aria-live="polite">{{ count() }}</span>
    </div>
    <nav class="switch" aria-label="Despensa o compra">
      <a
        [routerLink]="base + '/despensa'"
        [attr.aria-current]="current() === 'pantry' ? 'page' : null"
        >Despensa</a
      >
      <a
        [routerLink]="base + '/despensa/compra'"
        [attr.aria-current]="current() === 'shopping' ? 'page' : null"
        >{{ shoppingLabel() }}</a
      >
    </nav>
  `,
  styleUrl: './kitchen-header.sass',
})
export class KitchenHeader {
  readonly current = input.required<'pantry' | 'shopping'>();
  readonly count = input('');

  protected readonly base = inject(AREA_BASE);
  private readonly kitchen = inject(KitchenStore);
  protected readonly shoppingLabel = computed(() => {
    const n = this.kitchen.pendingCount();
    return n > 0 ? `Compra · ${n}` : 'Compra';
  });
}
