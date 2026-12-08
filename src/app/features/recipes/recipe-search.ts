import { computed, Service, signal } from '@angular/core';

/**
 * Texto del buscador de la barra superior. Lo escribe el armazón y lo lee el
 * inicio, que muestra los resultados en lugar de la cuadrícula completa.
 */
@Service()
export class RecipeSearch {
  readonly query = signal('');
  readonly active = computed(() => this.query().trim().length > 0);

  clear(): void {
    this.query.set('');
  }
}
