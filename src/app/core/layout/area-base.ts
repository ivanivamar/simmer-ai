import { InjectionToken } from '@angular/core';

/**
 * Ruta base de la zona con sesión: '' en la app y '/dev/app' en la zona de
 * desarrollo con datos ficticios. Los enlaces y las navegaciones absolutas
 * de las pantallas se construyen con ella.
 */
export const AREA_BASE = new InjectionToken<string>('AREA_BASE', { factory: () => '' });
