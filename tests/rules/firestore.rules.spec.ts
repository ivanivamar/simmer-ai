import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const rules = readFileSync('firestore.rules', 'utf8');
const ownerUid = /request\.auth\.uid == '([^']+)'/.exec(rules)?.[1] ?? '';
const otherUid = 'otra-cuenta';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-simmer-ai',
    firestore: { rules },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env.cleanup();
});

const owner = () => env.authenticatedContext(ownerUid).firestore();
const other = () => env.authenticatedContext(otherUid).firestore();
const anonymous = () => env.unauthenticatedContext().firestore();

describe('reglas de Firestore', () => {
  it('usa el mismo UID del propietario que la app', () => {
    const appOwner = readFileSync('src/app/core/auth/owner.ts', 'utf8');
    expect(ownerUid).not.toBe('');
    expect(appOwner).toContain(`OWNER_UID = '${ownerUid}'`);
  });

  it('el propietario lee y escribe su documento y sus subcolecciones', async () => {
    await assertSucceeds(setDoc(doc(owner(), 'users', ownerUid), { servings: 2 }));
    await assertSucceeds(getDoc(doc(owner(), 'users', ownerUid)));
    await assertSucceeds(setDoc(doc(owner(), 'users', ownerUid, 'recipes', 'r1'), { title: 'x' }));
    await assertSucceeds(getDoc(doc(owner(), 'users', ownerUid, 'recipes', 'r1')));
  });

  it('el propietario no puede escribir fuera de su rama', async () => {
    await assertFails(setDoc(doc(owner(), 'users', otherUid), { servings: 2 }));
    await assertFails(setDoc(doc(owner(), 'otra-coleccion', 'x'), { a: 1 }));
  });

  it('otra cuenta no puede leer ni escribir nada, ni siquiera su propia rama', async () => {
    await assertFails(getDoc(doc(other(), 'users', ownerUid)));
    await assertFails(setDoc(doc(other(), 'users', ownerUid, 'recipes', 'r1'), { title: 'x' }));
    await assertFails(setDoc(doc(other(), 'users', otherUid), { servings: 2 }));
  });

  it('sin sesión no se puede leer ni escribir', async () => {
    await assertFails(getDoc(doc(anonymous(), 'users', ownerUid)));
    await assertFails(setDoc(doc(anonymous(), 'users', ownerUid), { servings: 2 }));
  });
});
