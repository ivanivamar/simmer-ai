import { DestroyRef, inject, signal, type Signal } from '@angular/core';

/** Ancho a partir del cual se usa la disposición de escritorio. */
export const DESKTOP_QUERY = '(min-width: 720px)';

/**
 * Señal que sigue una media query. Debe llamarse en un contexto de inyección
 * (un constructor o un inicializador de campo).
 */
export function mediaQuery(query: string): Signal<boolean> {
  const list = typeof matchMedia === 'function' ? matchMedia(query) : null;
  const matches = signal(list?.matches ?? false);
  if (list) {
    const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
    list.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => list.removeEventListener('change', onChange));
  }
  return matches.asReadonly();
}
