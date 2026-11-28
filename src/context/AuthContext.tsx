import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  appleProvider,
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type { UserPrivate, UserPublic } from '../types/vybe';
import { seedInitialContentIfEmpty } from '../services/vybeData';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserPublic | null;
  privateData: UserPrivate | null;
  isAdmin: boolean;
  isAuthReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
    username: string;
    country: string;
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function formatUsername(raw: string, uid: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 22);
  if (clean.length >= 3) return clean;
  return `vybe_${uid.slice(0, 6).toLowerCase()}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublic | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivate | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  const ensureUserDocuments = async (
    user: User,
    extra?: { displayName?: string; username?: string; country?: string }
  ): Promise<UserPublic> => {
    const publicRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'info');

    let publicSnap;
    try {
      publicSnap = await getDoc(publicRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    let publicData: UserPublic;
    if (!publicSnap.exists()) {
      const displayName = (
        extra?.displayName ||
        user.displayName ||
        user.email?.split('@')[0] ||
        'VYBE Creator'
      ).slice(0, 60);
      const username = formatUsername(
        extra?.username || user.email?.split('@')[0] || displayName,
        user.uid
      );
      const newPublic: Record<string, unknown> = {
        uid: user.uid,
        username,
        displayName,
        bio: 'Creating and connecting on VYBE.',
        country: (extra?.country || 'Global').slice(0, 64),
        interests: ['design', 'music', 'photography'],
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        isVerified: false,
        isSuspended: false,
        isPrivateAccount: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) newPublic.photoURL = user.photoURL;
      try {
        await setDoc(publicRef, newPublic);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
      }
      const created = await getDoc(publicRef);
      publicData = { uid: user.uid, ...created.data() } as UserPublic;
    } else {
      publicData = { uid: user.uid, ...publicSnap.data() } as UserPublic;
    }

    let privateSnap;
    try {
      privateSnap = await getDoc(privateRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`);
    }

    if (!privateSnap.exists()) {
      const newPrivate: Record<string, unknown> = {
        uid: user.uid,
        email: user.email || '',
        blockedUserIds: [],
        savedPostIds: [],
        language: localStorage.getItem('vybe_lang') === 'ar' ? 'ar' : 'en',
        theme: (localStorage.getItem('vybe_theme') as 'light' | 'dark' | 'system') || 'system',
        notificationPrefs: {
          follows: true,
          likes: true,
          comments: true,
          mentions: true,
          messages: true,
          community: true,
        },
        privacySettings: {
          privateAccount: false,
          allowMessagesFrom: 'everyone',
          showActivityStatus: true,
          showReadReceipts: true,
          personalizedRecommendations: true,
          safeContentFilter: true,
        },
        subscriptionTier: 'free',
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(privateRef, newPrivate);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/private/info`);
      }
    }

    await seedInitialContentIfEmpty(publicData);
    return publicData;
  };

  useEffect(() => {
    let unsubPublic: (() => void) | null = null;
    let unsubPrivate: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubPublic) {
        unsubPublic();
        unsubPublic = null;
      }
      if (unsubPrivate) {
        unsubPrivate();
        unsubPrivate = null;
      }

      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPrivateData(null);
        setIsAdmin(false);
        setIsAuthReady(true);
        return;
      }

      try {
        await ensureUserDocuments(user);

        // Check admin privilege
        const isBootstrap =
          user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified === true;
        let hasAdminDoc = false;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          hasAdminDoc = adminSnap.exists();
        } catch {
          hasAdminDoc = false;
        }
        setIsAdmin(isBootstrap || hasAdminDoc);

        unsubPublic = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            if (snap.exists()) {
              setProfile({ uid: snap.id, ...snap.data() } as UserPublic);
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
        );

        unsubPrivate = onSnapshot(
          doc(db, 'users', user.uid, 'private', 'info'),
          (snap) => {
            if (snap.exists()) {
              setPrivateData(snap.data() as UserPrivate);
            }
          },
          (err) =>
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`)
        );
      } catch (err) {
        console.error('Auth bootstrap error:', err);
      } finally {
        setIsAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubPublic) unsubPublic();
      if (unsubPrivate) unsubPrivate();
    };
  }, []);

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'This sign-in method is not enabled yet in Firebase Console -> Authentication -> Sign-in method.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Invalid email or password.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Sign-in window was closed before completion.';
    }
    return msg;
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  const loginWithApple = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, appleProvider);
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  const registerWithEmail = async (params: {
    email: string;
    password: string;
    displayName: string;
    username: string;
    country: string;
  }) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password
      );
      await updateProfile(cred.user, { displayName: params.displayName.trim() });
      await ensureUserDocuments(cred.user, {
        displayName: params.displayName,
        username: params.username,
        country: params.country,
      });
      await sendEmailVerification(cred.user).catch(() => {});
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    setFirebaseUser({ ...auth.currentUser });
    return auth.currentUser.emailVerified;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const deleteAccount = async () => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'private', 'info')).catch(() => {});
      await deleteDoc(doc(db, 'users', uid)).catch(() => {});
      await deleteUser(auth.currentUser);
    } catch (err) {
      const m = mapAuthError(err);
      setAuthError(m);
      throw new Error(m);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateData,
        isAdmin,
        isAuthReady,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithGoogle,
        loginWithApple,
        loginWithEmail,
        registerWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshVerification,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
