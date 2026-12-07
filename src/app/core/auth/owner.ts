/**
 * UID de la única cuenta que puede usar la app. Tiene que coincidir con el de
 * firestore.rules: la app usa este valor para decidir qué pantallas enseña, y
 * las reglas son las que de verdad protegen los datos.
 */
export const OWNER_UID = 'Bx0FQe4acEQw6O98kS5AItlMbDE2';

export function isOwnerUid(uid: string | null | undefined, ownerUid = OWNER_UID): boolean {
  return !!uid && uid === ownerUid;
}
