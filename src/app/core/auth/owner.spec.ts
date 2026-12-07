import { isOwnerUid, OWNER_UID_PLACEHOLDER } from './owner';

describe('isOwnerUid', () => {
  it('acepta solo el UID del propietario', () => {
    expect(isOwnerUid('abc', 'abc')).toBe(true);
    expect(isOwnerUid('otro', 'abc')).toBe(false);
  });

  it('rechaza la ausencia de sesión', () => {
    expect(isOwnerUid(null, 'abc')).toBe(false);
    expect(isOwnerUid(undefined, 'abc')).toBe(false);
    expect(isOwnerUid('', 'abc')).toBe(false);
  });

  it('no deja pasar a nadie mientras el propietario sea el marcador', () => {
    expect(isOwnerUid(OWNER_UID_PLACEHOLDER, OWNER_UID_PLACEHOLDER)).toBe(false);
    expect(isOwnerUid('abc', OWNER_UID_PLACEHOLDER)).toBe(false);
  });
});
