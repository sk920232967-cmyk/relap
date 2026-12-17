import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithPhonePassword: (phone: string, password: string) => Promise<void>;
  registerWithPhonePassword: (phone: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizePhoneToAuthEmail(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 10 || digits.length > 15) {
    throw new Error('Please enter a valid 10 to 15 digit phone number (e.g. 919876543210).');
  }
  return `${digits}@phone.relap.in`;
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Phone & Password login requires enabling the Email/Password sign-in provider in your Firebase Console (Authentication → Sign-in method → Email/Password). You can also sign in right now with Google.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect phone number or password. Check your details or switch to Create Account.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account for this phone number already exists. Please use Sign In instead.';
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

  const signInWithPhonePassword = async (phone: string, password: string) => {
    setAuthError(null);
    try {
      const authEmail = normalizePhoneToAuthEmail(phone);
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      await signInWithEmailAndPassword(auth, authEmail, password);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  };

  const registerWithPhonePassword = async (phone: string, password: string) => {
    setAuthError(null);
    try {
      const authEmail = normalizePhoneToAuthEmail(phone);
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      await createUserWithEmailAndPassword(auth, authEmail, password);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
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
