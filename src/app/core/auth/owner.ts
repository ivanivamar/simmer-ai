/**
 * UID de la única cuenta que puede usar la app. Debe coincidir con el de
 * firestore.rules. Mientras sea el marcador, nadie tiene acceso y la pantalla
 * de entrada muestra el UID de la cuenta con la que se ha entrado.
 */
export const OWNER_UID_PLACEHOLDER = 'OWNER_UID_PENDIENTE';
export const OWNER_UID: string = OWNER_UID_PLACEHOLDER;

export function isOwnerUid(uid: string | null | undefined, ownerUid = OWNER_UID): boolean {
  return !!uid && ownerUid !== OWNER_UID_PLACEHOLDER && uid === ownerUid;
}
