import { defineConfig } from 'vitest/config';

// Tests de las reglas de seguridad. Se ejecutan contra el emulador de Firestore
// con `npm run test:rules`, que lo arranca y lo para.
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.spec.ts'],
    environment: 'node',
    testTimeout: 15000,
  },
});
