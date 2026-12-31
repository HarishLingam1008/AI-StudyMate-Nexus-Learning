import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Public Firebase web config. Values may be overridden per-deployment with
// VITE_FIREBASE_* env vars (Vercel -> Settings -> Environment Variables);
// otherwise the committed firebase-applet-config.json is used. These values
// are identifiers, not secrets — access is controlled by Firebase Auth
// authorized domains + Firestore security rules.
const env = import.meta.env;
const resolvedConfig = {
  ...firebaseConfig,
  ...(env.VITE_FIREBASE_API_KEY ? { apiKey: env.VITE_FIREBASE_API_KEY } : {}),
  ...(env.VITE_FIREBASE_AUTH_DOMAIN
    ? { authDomain: env.VITE_FIREBASE_AUTH_DOMAIN }
    : {}),
  ...(env.VITE_FIREBASE_PROJECT_ID
    ? { projectId: env.VITE_FIREBASE_PROJECT_ID }
    : {}),
  ...(env.VITE_FIREBASE_STORAGE_BUCKET
    ? { storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET }
    : {}),
  ...(env.VITE_FIREBASE_MESSAGING_SENDER_ID
    ? { messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID }
    : {}),
  ...(env.VITE_FIREBASE_APP_ID ? { appId: env.VITE_FIREBASE_APP_ID } : {}),
};

// Use the app's own domain as authDomain in production (proxied to
// Firebase via vercel.json rewrites). With the default firebaseapp.com
// authDomain, mobile Chrome's storage partitioning silently drops the
// redirect sign-in result, so the user returns still signed out.
if (
  typeof window !== 'undefined' &&
  window.location.hostname.endsWith('.vercel.app')
) {
  resolvedConfig.authDomain = window.location.hostname;
}

const app = getApps().length ? getApp() : initializeApp(resolvedConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
// Keep the user signed in across reloads / redirect sign-in round-trips.
void setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('[Firebase Auth] Could not set local persistence:', err);
});
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
