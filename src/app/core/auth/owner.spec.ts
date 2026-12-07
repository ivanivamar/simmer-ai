import { isOwnerUid, OWNER_UID } from './owner';

describe('isOwnerUid', () => {
  it('acepta solo el UID del propietario', () => {
    expect(isOwnerUid(OWNER_UID)).toBe(true);
    expect(isOwnerUid('otra-cuenta')).toBe(false);
  });

  it('rechaza la ausencia de sesión', () => {
    expect(isOwnerUid(null)).toBe(false);
    expect(isOwnerUid(undefined)).toBe(false);
    expect(isOwnerUid('')).toBe(false);
  });
});
