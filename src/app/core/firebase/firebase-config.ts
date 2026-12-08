import type { FirebaseOptions } from 'firebase/app';

// Configuración de la app web de Firebase. Es pública por diseño: lo que protege
// los datos son las reglas de seguridad y App Check, no ocultar estos valores.
export const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyBw_WYswBy5YJSkXSM_LOFWPm7hqlbgjDY',
  authDomain: 'simmer-ai.firebaseapp.com',
  projectId: 'simmer-ai',
  storageBucket: 'simmer-ai.firebasestorage.app',
  messagingSenderId: '203290318181',
  appId: '1:203290318181:web:803137946ec54ba72a7d8c',
};

// Clave de sitio de Fraud Defense (antes reCAPTCHA Enterprise) para App Check.
// También es pública.
// AI Logic exige App Check: sin esta clave, la IA responde 401/403.
export const recaptchaSiteKey = '6LetOUIuAAAAAId2N0ZUASBgMbxOGQt19FTZmNwI';
