import { Platform } from 'react-native';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  browserLocalPersistence,
  setPersistence,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { FIREBASE_CONFIG, isFirebaseConfigured } from '../config/firebaseConfig';
import type { UserProfile } from '../types/vfx';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

function ensureFirebase(): { app: FirebaseApp; auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured()) return null;

  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  }

  if (!authInstance) {
    authInstance = getAuth(appInstance);
    if (Platform.OS === 'web') {
      setPersistence(authInstance, browserLocalPersistence).catch(() => {});
    }
  }

  if (!dbInstance) {
    try {
      dbInstance = initializeFirestore(appInstance, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      dbInstance = getFirestore(appInstance);
    }
  }

  return { app: appInstance, auth: authInstance, db: dbInstance };
}

export function getFirebaseDb(): Firestore | null {
  return ensureFirebase()?.db ?? null;
}

export function mapFirebaseUser(user: User | null): UserProfile | null {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'VFX Crew',
    email: user.email || '',
    photoURL: user.photoURL || null,
  };
}

export function subscribeToAuthState(
  cb: (user: UserProfile | null) => void
): () => void {
  const fb = ensureFirebase();
  if (!fb) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(fb.auth, (u) => {
    cb(mapFirebaseUser(u));
  });
}

export async function completeRedirectSignIn(): Promise<UserProfile | null> {
  const fb = ensureFirebase();
  if (!fb) return null;
  try {
    const res = await getRedirectResult(fb.auth);
    return mapFirebaseUser(res?.user ?? null);
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<UserProfile | null> {
  const fb = ensureFirebase();
  if (!fb) {
    throw new Error('Firebase is not configured yet.');
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(fb.auth, provider);
    return mapFirebaseUser(result.user);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(fb.auth, provider);
      return null;
    }
    throw err;
  }
}

export async function signOutGoogle(): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) return;
  await signOut(fb.auth);
}

export async function updateFirebaseDisplayName(
  newName: string
): Promise<UserProfile | null> {
  const fb = ensureFirebase();
  if (!fb?.auth.currentUser) return null;
  await updateProfile(fb.auth.currentUser, { displayName: newName.trim() });
  return mapFirebaseUser(fb.auth.currentUser);
}
