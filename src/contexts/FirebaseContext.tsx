import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOutGoogle: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && nextUser.emailVerified) {
        const userPath = `users/${nextUser.uid}`;
        try {
          const ref = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(ref);
          const safeName = (nextUser.displayName || nextUser.email?.split('@')[0] || 'Traveler')
            .replace(/[<>]/g, '')
            .trim()
            .slice(0, 24) || 'Traveler';
          if (!snap.exists()) {
            await setDoc(ref, {
              uid: nextUser.uid,
              displayName: safeName,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(
              ref,
              {
                uid: nextUser.uid,
                displayName: safeName,
                createdAt: snap.data().createdAt || serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, userPath);
          } catch {
            // Logged structured error cleanly
          }
        }
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.';
      setAuthError(
        msg.includes('popup-closed')
          ? 'Google sign-in popup was closed before completing.'
          : msg.includes('popup-blocked')
            ? 'Popup blocked by browser. Allow popups or open in a full tab.'
            : 'Could not complete Google Sign-In. Please try again.'
      );
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const signOutGoogle = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOutGoogle,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebaseAuth(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  return ctx;
}
