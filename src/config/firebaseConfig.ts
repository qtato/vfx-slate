// Firebase Web App configuration for VFX Slate
export const FIREBASE_CONFIG = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyAxwVyR-gx1U3lgCGt0-jnrjBT3feMhxOQ',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'vfx-slate.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'vfx-slate',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'vfx-slate.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '374429384868',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:374429384868:web:869d59bf11fa4b45376631',
  measurementId: 'G-H6NLWFMK85',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.projectId &&
      !FIREBASE_CONFIG.apiKey.includes('YOUR_')
  );
}
