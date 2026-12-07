import { TestBed } from '@angular/core/testing';
import { SwUpdate, type VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { ToastService } from '../../shared/toast/toast-service';
import { AppUpdates } from './app-updates';

describe('AppUpdates', () => {
  const versionUpdates = new Subject<VersionEvent>();
  const unrecoverable = new Subject<{ type: 'UNRECOVERABLE_STATE'; reason: string }>();
  const swUpdate = {
    isEnabled: true,
    versionUpdates,
    unrecoverable,
    checkForUpdate: vi.fn(async () => false),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: SwUpdate, useValue: swUpdate }] });
  });

  const ready = { type: 'VERSION_READY' } as VersionEvent;

  it('avisa de una versión nueva y la carga al pulsar «Actualizar»', () => {
    const reload = vi.fn();
    TestBed.inject(AppUpdates).start(reload);
    versionUpdates.next(ready);

    const toast = TestBed.inject(ToastService).current();
    expect(toast?.title).toBe('Hay una versión nueva de Simmer');
    toast?.action?.run();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('ignora el resto de eventos de versión', () => {
    TestBed.inject(AppUpdates).start(vi.fn());
    versionUpdates.next({ type: 'VERSION_DETECTED' } as VersionEvent);
    expect(TestBed.inject(ToastService).current()).toBeNull();
  });

  it('pide recargar si la versión guardada queda inservible', () => {
    TestBed.inject(AppUpdates).start(vi.fn());
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'x' });
    expect(TestBed.inject(ToastService).current()?.kind).toBe('error');
  });

  it('no hace nada si el service worker no está activo', () => {
    swUpdate.isEnabled = false;
    TestBed.inject(AppUpdates).start(vi.fn());
    versionUpdates.next(ready);
    expect(TestBed.inject(ToastService).current()).toBeNull();
    swUpdate.isEnabled = true;
  });
});
