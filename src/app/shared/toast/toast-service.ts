import { Service, signal } from '@angular/core';

export interface Toast {
  /** «error» en rojo claro; «offline» en amarillo; «info» sin color. */
  kind: 'error' | 'offline' | 'info';
  title: string;
  text?: string;
  action?: { label: string; run: () => void };
  /** Milisegundos hasta que se cierra solo; sin valor, se queda hasta cerrarlo. */
  duration?: number;
}

/**
 * Avisos flotantes. Se muestra uno cada vez: uno nuevo sustituye al anterior.
 * El componente <app-toast-host> los pinta.
 */
@Service()
export class ToastService {
  private readonly currentToast = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly current = this.currentToast.asReadonly();

  show(toast: Toast): void {
    clearTimeout(this.timer);
    this.currentToast.set(toast);
    if (toast.duration) this.timer = setTimeout(() => this.dismiss(), toast.duration);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.currentToast.set(null);
  }
}
