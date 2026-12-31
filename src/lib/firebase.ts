import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  linkWithCredential,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'libensirna3@gmail.com';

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
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface AuthActionResult {
  ok: boolean;
  cancelled?: boolean;
  errorCode?: string;
  message?: string;
}

export type GoogleSignInResult = AuthActionResult;

let inFlightSignIn: Promise<GoogleSignInResult> | null = null;

function mapAuthError(err: unknown): AuthActionResult {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
    return {
      ok: false,
      cancelled: true,
      errorCode: code,
      message: 'Sign-in popup was closed before finishing.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      ok: false,
      errorCode: code,
      message: 'Your browser blocked the Google sign-in popup. Use Email & Password above or allow popups for this site.',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      ok: false,
      errorCode: code,
      message: 'Network error while reaching authentication. Check your connection or try disabling strict ad/tracker blockers.',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return {
      ok: false,
      errorCode: code,
      message: 'This domain is not yet authorized in Firebase Authentication settings.',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      ok: false,
      errorCode: code,
      message: 'Email/Password sign-in is not enabled yet in your Firebase Console. Go to Authentication → Sign-in method → Email/Password and turn it on.',
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return {
      ok: false,
      errorCode: code,
      message: 'Incorrect email or password. Please check your details and try again.',
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      ok: false,
      errorCode: code,
      message: 'Please enter a valid email address.',
    };
  }
  if (code === 'auth/email-already-in-use') {
    return {
      ok: false,
      errorCode: code,
      message: 'An account with this email already exists. Switch to Sign In or use Forgot Password.',
    };
  }
  if (code === 'auth/weak-password') {
    return {
      ok: false,
      errorCode: code,
      message: 'Password must be at least 6 characters long (8+ recommended).',
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      ok: false,
      errorCode: code,
      message: 'Too many attempts. Please wait a minute and try again.',
    };
  }
  if (code === 'auth/requires-recent-login') {
    return {
      ok: false,
      errorCode: code,
      message: 'For security, please sign out and sign back in before changing your email or password.',
    };
  }
  if (code === 'auth/provider-already-linked' || code === 'auth/credential-already-in-use') {
    return {
      ok: false,
      errorCode: code,
      message: 'This sign-in method is already linked to an account.',
    };
  }
  return {
    ok: false,
    errorCode: code || 'auth/unknown',
    message: 'Could not complete authentication. Please try again in a moment.',
  };
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  if (inFlightSignIn) {
    return inFlightSignIn;
  }

  inFlightSignIn = signInWithPopup(auth, googleProvider)
    .then((): GoogleSignInResult => ({ ok: true }))
    .catch((err): GoogleSignInResult => mapAuthError(err))
    .finally(() => {
      inFlightSignIn = null;
    });

  return inFlightSignIn;
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    return { ok: false, message: 'Please enter both your email and password.' };
  }
  try {
    await signInWithEmailAndPassword(auth, cleanEmail, password);
    return { ok: true };
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function registerEmailPasswordAccount(
  email: string,
  password: string,
): Promise<AuthActionResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, message: 'Please choose a password of at least 8 characters.' };
  }
  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await sendEmailVerification(cred.user);
    return {
      ok: true,
      message: `Account created for ${cleanEmail}. We sent a verification link to your inbox—please click it to activate access.`,
    };
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function sendPasswordReset(email: string): Promise<AuthActionResult> {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    return { ok: false, message: 'Enter your email address first so we can send a reset link.' };
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return {
      ok: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    };
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function resendVerificationEmail(): Promise<AuthActionResult> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, message: 'Please sign in first.' };
  }
  try {
    await sendEmailVerification(user);
    return {
      ok: true,
      message: `Verification email resent to ${user.email}. Check your inbox and spam folder.`,
    };
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function reloadCurrentUser(): Promise<{ emailVerified: boolean; email: string | null }> {
  const user = auth.currentUser;
  if (!user) return { emailVerified: false, email: null };
  await reload(user);
  await user.getIdToken(true);
  return { emailVerified: user.emailVerified, email: user.email };
}

export function userHasPasswordProvider(user: typeof auth.currentUser): boolean {
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'password');
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
): Promise<AuthActionResult> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    return { ok: false, message: 'Please sign in first.' };
  }
  if (newPassword.length < 8) {
    return { ok: false, message: 'New password must be at least 8 characters long.' };
  }

  try {
    if (userHasPasswordProvider(user)) {
      if (!currentPassword) {
        return { ok: false, message: 'Please enter your current password to confirm this change.' };
      }
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      return { ok: true, message: 'Your admin password has been updated.' };
    } else {
      const cred = EmailAuthProvider.credential(user.email, newPassword);
      await linkWithCredential(user, cred);
      return {
        ok: true,
        message: `Password login is now enabled for ${user.email}.`,
      };
    }
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function changeAdminEmail(
  currentPassword: string,
  newEmail: string,
  beforeUpdate?: () => Promise<void>,
): Promise<AuthActionResult> {
  const user = auth.currentUser;
  const cleanEmail = newEmail.trim();
  if (!user || !user.email) {
    return { ok: false, message: 'Please sign in first.' };
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, message: 'Please enter a valid new email address.' };
  }
  if (cleanEmail.toLowerCase() === user.email.toLowerCase()) {
    return { ok: false, message: 'The new email matches your current email.' };
  }

  try {
    if (userHasPasswordProvider(user)) {
      if (!currentPassword) {
        return { ok: false, message: 'Please enter your current password to confirm this email change.' };
      }
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
    }
    if (beforeUpdate) {
      await beforeUpdate();
    }
    await verifyBeforeUpdateEmail(user, cleanEmail);
    return {
      ok: true,
      message: `Confirmation link sent to ${cleanEmail}. Once you click it, your admin login email will switch automatically and keep your store access.`,
    };
  } catch (err) {
    return mapAuthError(err);
  }
}

export async function signOutUser() {
  return signOut(auth);
}

export function isUserBootstrappedAdmin(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(emailVerified && email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL);
}

