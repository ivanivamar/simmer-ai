import { TestBed } from '@angular/core/testing';
import { ConfirmHost } from './confirm-host';
import { ConfirmService } from './confirm-service';

describe('diálogo de confirmación', () => {
  const request = {
    title: '¿Eliminar esta receta?',
    text: 'No se puede deshacer.',
    confirmLabel: 'Eliminar',
    destructive: true,
  };

  async function render() {
    const fixture = TestBed.createComponent(ConfirmHost);
    await fixture.whenStable();
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
      confirm: TestBed.inject(ConfirmService),
    };
  }

  it('resuelve true al confirmar', async () => {
    const { fixture, el, confirm } = await render();
    const answer = confirm.ask(request);
    await fixture.whenStable();
    expect(el.querySelector('h2')?.textContent).toBe('¿Eliminar esta receta?');
    const ok = el.querySelector<HTMLButtonElement>('button.ok')!;
    expect(ok.classList).toContain('ok--destructive');
    ok.click();
    await expect(answer).resolves.toBe(true);
    expect(confirm.pending()).toBeNull();
  });

  it('resuelve false al cancelar', async () => {
    const { fixture, el, confirm } = await render();
    const answer = confirm.ask(request);
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('button.cancel')!.click();
    await expect(answer).resolves.toBe(false);
  });

  it('cancela la pregunta anterior si llega otra', async () => {
    const confirm = TestBed.inject(ConfirmService);
    const first = confirm.ask(request);
    confirm.ask({ ...request, title: 'Otra' });
    await expect(first).resolves.toBe(false);
    expect(confirm.pending()?.title).toBe('Otra');
  });
});
