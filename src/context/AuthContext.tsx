import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  ADMIN_PHONE_DIGITS,
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
} from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithPhonePassword: (identifier: string, password: string) => Promise<void>;
  registerWithPhonePassword: (identifier: string, password: string) => Promise<void>;
  setAccountPassword: (newPassword: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeIdentifierToAuthEmail(identifier: string): string {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length < 10 || digits.length > 15) {
    throw new Error('Enter a valid email or 10 to 15 digit phone number (e.g. 9992369151).');
  }
  if (digits === ADMIN_PHONE_DIGITS || digits === `91${ADMIN_PHONE_DIGITS}`) {
    return BOOTSTRAPPED_ADMIN_EMAIL;
  }
  return `${digits}@phone.relap.in`;
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Password login requires enabling the Email/Password sign-in provider in Firebase Console (Authentication → Sign-in method → Email/Password). You can also sign in right now with Google.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect phone/email or password. Check your details or switch to Create Account.';
  }
  if (code === 'auth/email-already-in-use' || code === 'auth/provider-already-linked') {
    return 'A password login is already linked to this account. Use Sign In instead.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For security, please sign out and sign in again before changing your password.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return error instanceof Error ? error.message : 'Unable to complete sign-in.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      if (
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAdmin(true);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      setAdminCheckLoading(true);
      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAdminCheckLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  };

  const signInWithPhonePassword = async (identifier: string, password: string) => {
    setAuthError(null);
    try {
      const authEmail = normalizeIdentifierToAuthEmail(identifier);
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      await signInWithEmailAndPassword(auth, authEmail, password);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  };

  const registerWithPhonePassword = async (identifier: string, password: string) => {
    setAuthError(null);
    try {
      const authEmail = normalizeIdentifierToAuthEmail(identifier);
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      await createUserWithEmailAndPassword(auth, authEmail, password);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  };

  const setAccountPassword = async (newPassword: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('Sign in as an administrator first to set a password.');
    }
    if (newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    const hasPasswordProvider = current.providerData.some((p) => p.providerId === 'password');
    try {
      if (hasPasswordProvider) {
        await updatePassword(current, newPassword);
      } else {
        const cred = EmailAuthProvider.credential(current.email, newPassword);
        await linkWithCredential(current, cred);
      }
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setIsAdmin(false);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  };

  const clearAuthError = () => setAuthError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminCheckLoading,
        authError,
        signInWithGoogle,
        signInWithPhonePassword,
        registerWithPhonePassword,
        setAccountPassword,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
