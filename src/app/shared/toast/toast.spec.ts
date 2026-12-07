import { TestBed } from '@angular/core/testing';
import { ToastHost } from './toast-host';
import { ToastService } from './toast-service';

describe('avisos flotantes', () => {
  afterEach(() => vi.useRealTimers());

  async function render() {
    const fixture = TestBed.createComponent(ToastHost);
    await fixture.whenStable();
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
      toasts: TestBed.inject(ToastService),
    };
  }

  it('muestra el aviso con su título, texto y acción, y lo cierra', async () => {
    const { fixture, el, toasts } = await render();
    const retry = vi.fn();
    toasts.show({
      kind: 'error',
      title: 'No se pudo generar la receta',
      text: 'Tu petición sigue en el campo.',
      action: { label: 'Reintentar', run: retry },
    });
    await fixture.whenStable();
    expect(el.querySelector('.toast')?.classList).toContain('toast--error');
    expect(el.textContent).toContain('No se pudo generar la receta');
    expect(el.textContent).toContain('Tu petición sigue en el campo.');

    el.querySelector<HTMLButtonElement>('.action')!.click();
    await fixture.whenStable();
    expect(retry).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.toast')).toBeNull();
  });

  it('un aviso nuevo sustituye al anterior', async () => {
    const { fixture, el, toasts } = await render();
    toasts.show({ kind: 'info', title: 'Primero' });
    toasts.show({ kind: 'offline', title: 'Sin conexión' });
    await fixture.whenStable();
    expect(el.querySelectorAll('.toast').length).toBe(1);
    expect(el.textContent).toContain('Sin conexión');
  });

  it('se cierra con su botón', async () => {
    const { fixture, el, toasts } = await render();
    toasts.show({ kind: 'info', title: 'Otro' });
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.close')!.click();
    expect(toasts.current()).toBeNull();
  });

  it('se cierra solo si tiene duración', () => {
    vi.useFakeTimers();
    const toasts = TestBed.inject(ToastService);
    toasts.show({ kind: 'info', title: 'Receta guardada', duration: 3000 });
    vi.advanceTimersByTime(2999);
    expect(toasts.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(toasts.current()).toBeNull();
  });
});
