import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { FakeAuth } from '../../../testing/fake-auth';
import { AuthService } from '../../core/auth/auth-service';
import { SignInPage, signInErrorMessage } from './sign-in-page';

describe('SignInPage', () => {
  let auth: FakeAuth;

  beforeEach(() => {
    auth = new FakeAuth();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(SignInPage);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const button = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('button.primary')!;

  it('muestra el botón de Google', async () => {
    const { el } = await render();
    expect(button(el).textContent?.trim()).toBe('Continuar con Google');
    expect(button(el).querySelector('svg.google')).not.toBeNull();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('inicia sesión con Google al pulsar el botón', async () => {
    const { el, fixture } = await render();
    button(el).click();
    await fixture.whenStable();
    expect(auth.signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it('muestra un aviso si falla el inicio de sesión', async () => {
    auth.signInWithGoogle.mockRejectedValueOnce(
      new FirebaseError('auth/network-request-failed', ''),
    );
    const { el, fixture } = await render();
    button(el).click();
    await fixture.whenStable();
    expect(el.querySelector('.error')?.textContent).toContain('No hay conexión');
  });

  it('con una cuenta sin acceso muestra un aviso y permite cerrar sesión', async () => {
    auth.signInAs('otra-cuenta', false, 'otra@example.com');
    const { el, fixture } = await render();
    expect(el.querySelector('.notice')?.textContent).toContain('Esta cuenta no tiene acceso');
    expect(el.querySelector('.notice')?.textContent).toContain('otra@example.com');
    expect(button(el).textContent?.trim()).toBe('Usar otra cuenta de Google');

    el.querySelector<HTMLButtonElement>('.notice button')!.click();
    await fixture.whenStable();
    expect(auth.signOut).toHaveBeenCalled();
    expect(el.querySelector('.notice')).toBeNull();
  });

  it('va al inicio en cuanto entra el propietario', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const { fixture } = await render();
    auth.signInAs('propietario', true);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith('/recetas');
  });
});

describe('signInErrorMessage', () => {
  it('ignora que el usuario cierre la ventana de Google', () => {
    expect(signInErrorMessage(new FirebaseError('auth/popup-closed-by-user', ''))).toBeNull();
    expect(signInErrorMessage(new FirebaseError('auth/cancelled-popup-request', ''))).toBeNull();
  });

  it('explica cuando el navegador bloquea la ventana', () => {
    expect(signInErrorMessage(new FirebaseError('auth/popup-blocked', ''))).toContain(
      'ventanas emergentes',
    );
  });

  it('da un mensaje genérico para el resto de errores', () => {
    expect(signInErrorMessage(new Error('x'))).toBe(
      'No se ha podido iniciar sesión. Vuelve a intentarlo.',
    );
  });
});
