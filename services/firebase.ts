import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  initializeFirestore, 
  doc, 
  setDoc, 
  getDoc,
  updateDoc
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Use initializeFirestore with long polling to bypass WebSocket restrictions in the sandboxed preview environment
export const db = firebaseConfig.firestoreDatabaseId 
  ? initializeFirestore(app, { experimentalForceLongPolling: true }, firebaseConfig.firestoreDatabaseId)
  : initializeFirestore(app, { experimentalForceLongPolling: true });

// Provider for Google Sign-In
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Register a user with email and password
 */
export const registerWithEmail = async (email: string, password: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

/**
 * Sign in a user with email and password
 */
export const loginWithEmail = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

/**
 * Detect if we're inside an iframe/webview or a mobile browser.
 * These environments block popup windows, so we must use a full redirect.
 */
export const googleRedirectRequired = (): boolean => {
  try {
    if (typeof window !== 'undefined' && window.top !== window.self) return true;
    if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|WebKit/i.test(navigator.userAgent)) return true;
  } catch {
    return true; // if window access throws, we're sandboxed — use redirect
  }
  return false;
};

/**
 * Sign in with Google.
 * On mobile/iframe uses full-page redirect (survives popup blocking);
 * on desktop keeps the standard popup flow.
 */
export const loginWithGoogle = async () => {
  if (googleRedirectRequired()) {
    // Navigates away to Google and back — returns null; the session
    // is picked up by pickUpGoogleRedirect() on app load.
    await signInWithRedirect(auth, googleProvider);
    return null;
  }
  const userCredential = await signInWithPopup(auth, googleProvider);
  return userCredential.user;
};

/**
 * Pick up a pending Google sign-in redirect (call once at app startup).
 * Resolves the session after the user returns from Google.
 */
export const pickUpGoogleRedirect = async (): Promise<void> => {
  try {
    // eslint-disable-next-line no-unused-expressions
    await getRedirectResult(auth);
  } catch (err: any) {
    if (err?.code !== 'auth/no-callback') {
      console.warn('Recogida de Google Sign-In falló:', err?.code || err);
    }
  }
};

/**
 * Log out current user
 */
export const logoutUser = async () => {
  await signOut(auth);
};

/**
 * Listen to authentication state changes
 */
export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * FIRMA DE CONSENTIMIENTO (registro legal, 2026-12-30):
 * Al aceptar el descargo de responsabilidad y los términos (login/registro),
 * se registra en Firestore la aceptación con fecha y hora.
 * Política de Privacidad §4: "Consentimiento registrado... con fecha y hora".
 */
export const recordConsent = async (
  email: string,
  lang: string,
): Promise<void> => {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const now = new Date().toISOString();
    const ref = doc(db, 'users', uid, 'consent', 'accepted');
    await setDoc(
      ref,
      {
        clauseVersion: 'v2026-12-30',
        terms: 'TERMS+v2026-12-30',
        privacy: 'PRIVACY+v2026-12-30',
        agreedAt: now,
        email,
        lang,
        channel: 'web',
        statementLangAccepted: lang,
        reconfirmedAt: now,
      },
      { merge: true },
    );
  } catch (err) {
    // El consentimiento NO bloquea el login: se registra en consola para
    // reintentar en la próxima sesión (reglas Firestore lo permiten por owner).
    console.warn('Consent record failed (no bloquea sesión):', err);
  }
};

/**
 * Save / Update full user state in Firestore
 */
export const saveUserData = async (userId: string, data: any) => {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, {
      ...data,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.error("Error saving user data in Firestore:", err);
    handleFirestoreError(err, OperationType.WRITE, path);
  }
};

/**
 * Get full user state from Firestore
 */
export const getUserData = async (userId: string) => {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, 'users', userId);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      return userDocSnap.data();
    }
    return null;
  } catch (err) {
    console.error("Error getting user data from Firestore:", err);
    handleFirestoreError(err, OperationType.GET, path);
  }
};
