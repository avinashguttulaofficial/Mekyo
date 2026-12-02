import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { apiFetch } from '../lib/api';
import { AccessStatus, PricingConfig, UserProfile } from '../types/mekyo';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  access: AccessStatus | null;
  pricing: PricingConfig;
  loading: boolean;
  authBusy: boolean;
  getToken: (forceRefresh?: boolean) => Promise<string | null>;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshPricing: () => Promise<void>;
}

const DEFAULT_PRICING: PricingConfig = {
  freeUsd: 0,
  proMonthlyUsd: 49,
  oneDayPassUsd: 9.9,
  oneDayPassHours: 24,
  razorpayConfigured: false,
  labels: {
    free: 'Free',
    pro: 'Pro',
    oneDayPass: 'One-Day Pro Pass',
  },
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [access, setAccess] = useState<AccessStatus | null>(null);
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);

  // Store ID token strictly in memory (never localStorage)
  const tokenRef = useRef<string | null>(null);

  const refreshPricing = useCallback(async () => {
    try {
      const data = await apiFetch<PricingConfig>('/api/pricing');
      setPricing(data);
    } catch (err) {
      console.error('Failed to load pricing config:', err);
    }
  }, []);

  const syncBackendProfile = useCallback(async (user: User | null) => {
    if (!user) {
      tokenRef.current = null;
      setProfile(null);
      setAccess(null);
      return null;
    }

    try {
      const idToken = await user.getIdToken();
      tokenRef.current = idToken;
      const data = await apiFetch<{ profile: UserProfile; access: AccessStatus }>(
        '/api/me',
        { token: idToken }
      );
      setProfile(data.profile);
      setAccess(data.access);
      return data.profile;
    } catch (error) {
      console.error('Failed to sync profile with server:', error);
      setProfile(null);
      setAccess(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshPricing();
  }, [refreshPricing]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await syncBackendProfile(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [syncBackendProfile]);

  const getToken = useCallback(async (forceRefresh = false) => {
    const current = auth.currentUser;
    if (!current) {
      tokenRef.current = null;
      return null;
    }
    const idToken = await current.getIdToken(forceRefresh);
    tokenRef.current = idToken;
    return idToken;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      setFirebaseUser(result.user);
      return await syncBackendProfile(result.user);
    } finally {
      setAuthBusy(false);
    }
  }, [syncBackendProfile]);

  const signOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await firebaseSignOut(auth);
      tokenRef.current = null;
      setFirebaseUser(null);
      setProfile(null);
      setAccess(null);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    await syncBackendProfile(auth.currentUser);
  }, [syncBackendProfile]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        access,
        pricing,
        loading,
        authBusy,
        getToken,
        signInWithGoogle,
        signOut,
        refreshSession,
        refreshPricing,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
