import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { storage } from '@/lib/storage';
import api from '@/lib/api';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';

interface User {
  id: string;
  userId: string;
  email: string;
  name?: string;
  preferredName?: string;
  workoutDays?: string[];
  avatar?: string;
  localAvatar?: string;
  goal?: string;
  trainingLevel?: string;
  gender?: string;
  age?: number;
  height?: number;
  weight?: number;
  goalWeight?: number;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isSyncing: boolean;
  syncProgress: number;
  registrationPhase: 'IDLE' | 'GENERATING' | 'SYNCING' | 'FINALIZING';
  registrationProgress: { generation: number; sync: number; overall: number };
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  completeRegistration: (onboardingData: any) => Promise<void>;
  checkEmailAvailability: (email: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [stagedRegistrationData, setStagedRegistrationData] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [registrationPhase, setRegistrationPhase] = useState<
    'IDLE' | 'GENERATING' | 'SYNCING' | 'FINALIZING'
  >('IDLE');
  const [registrationProgress, setRegistrationProgress] = useState({
    generation: 0,
    sync: 0,
    overall: 0,
  });
  const db = useSQLiteContext();

  const appState = useRef(AppState.currentState);
  const lastSyncTime = useRef(0);

  useEffect(() => {
    checkAuth();

    // Listen for app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Periodic sync every 15 minutes if active
    const interval = setInterval(() => {
      if (appState.current === 'active' && user) {
        triggerAutomatedSync();
      }
    }, 15 * 60 * 1000);

    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [user?.id]);

  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (
      appState.current.match(/inactive|background/) &&
      nextAppState === 'active'
    ) {
      console.log('[auth] App has come to the foreground, processing sync queue...');
      // Process outbox immediately on foreground
      syncService.processSyncQueue(db).catch(err => {
        console.warn('[auth] Immediate queue processing failed:', err);
      });
      triggerAutomatedSync();
    }
    appState.current = nextAppState;
  };

  const triggerAutomatedSync = async () => {
    const now = Date.now();
    // Throttle: don't sync more than once every 5 minutes automatically
    if (now - lastSyncTime.current < 5 * 60 * 1000) return;

    if (user) {
      lastSyncTime.current = now;
      syncService.syncAll(db, undefined, true).catch(err => {
        console.warn('[auth] Automated sync failed:', err);
      });
    }
  };

  async function checkAuth() {
    try {
      // Try local first — always set user from local DB immediately
      const localUser = await localDbService.getUserProfile(db);
      if (localUser) {
        setUser(localUser);
        setIsLoading(false);
      }

      const token = await storage.getItem('accessToken');
      if (token) {
        try {
          const response = await api.get('/auth/me');
          const userData = response.data.data;

          // Preserve local avatar if it exists
          if (localUser?.localAvatar) {
            userData.localAvatar = localUser.localAvatar;
          }

          setUser({ ...userData });
          await localDbService.saveUserProfile(db, userData);
        } catch (apiError: any) {
          const status = apiError?.response?.status;
          if (status === 404) {
            // /auth/me not available on this backend — silently use local data
          } else if (status === 401) {
            // Token expired and refresh failed — clear tokens
            await storage.deleteItem('accessToken');
            await storage.deleteItem('refreshToken');
            setUser(null);
            return;
          } else {
            // Network or other error — keep local user, log quietly
            console.warn('Could not refresh user from backend:', apiError?.message);
          }
        }

        // Background sync on app start (best-effort)
        syncService.syncAll(db).catch((err) => console.warn('Background sync failed:', err));
      }
    } catch (error) {
      console.error('Auth check failed', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function performInitialSync() {
    setIsSyncing(true);
    setSyncProgress(0);
    try {
      await syncService.syncAll(db, (progress) => {
        setSyncProgress(progress);
      });
      console.log('Initial sync completed successfully');
    } catch (error) {
      console.error('Initial sync failed', error);
      // We still proceed, but maybe alert user?
    } finally {
      setIsSyncing(false);
    }
  }

  async function signIn(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user: userData } = response.data.data;
    await storage.setItem('accessToken', accessToken);
    await storage.setItem('refreshToken', refreshToken);

    setUser(userData);
    await localDbService.saveUserProfile(db, userData);

    console.log('[auth] Login successful, starting initial sync...');
    // Trigger initial sync before redirecting or during
    await performInitialSync();

    console.log('[auth] Initial sync finished, redirecting to Dashboard');
    router.replace('/(tabs)');
  }

  async function signUp(name: string, email: string, password: string) {
    // Stage registration data and proceed to onboarding
    setStagedRegistrationData({ name, email, password });
    router.replace('/(auth)/onboarding');
  }

  async function completeRegistration(onboardingData: any) {
    if (!stagedRegistrationData) {
      throw new Error('No registration data staged');
    }

    setRegistrationPhase('GENERATING');
    setRegistrationProgress({ generation: 10, sync: 0, overall: 5 });

    const payload = {
      ...stagedRegistrationData,
      ...onboardingData,
    };

    try {
      // Phase 1: Generation
      // We'll simulate some incremental progress for the generation circle
      const genInterval = setInterval(() => {
        setRegistrationProgress((prev) => ({
          ...prev,
          generation: Math.min(prev.generation + 5, 90),
          overall: Math.min(prev.overall + 2, 45),
        }));
      }, 200);

      let response;
      try {
        response = await api.post('/auth/register', payload);
      } finally {
        clearInterval(genInterval);
      }

      setRegistrationProgress((prev) => ({ ...prev, generation: 100, overall: 50 }));

      const { accessToken, refreshToken, user: userData } = response.data.data;

      // Normalize workoutDays for UI consistency before initial save
      if (userData.workoutDays) {
        userData.workoutDays = userData.workoutDays.map((day: string) => {
          const lower = day.toLowerCase();
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        });
      }

      await storage.setItem('accessToken', accessToken);
      await storage.setItem('refreshToken', refreshToken);

      setUser(userData);
      await localDbService.saveUserProfile(db, userData);

      // Phase 2: Syncing
      setRegistrationPhase('SYNCING');
      await syncService.syncAll(db, (progress) => {
        setRegistrationProgress({
          generation: 100,
          sync: Math.round(progress * 100),
          overall: 50 + Math.round(progress * 45), // 50% to 95%
        });
      });

      // Phase 3: Finalizing
      setRegistrationPhase('FINALIZING');
      setRegistrationProgress({ generation: 100, sync: 100, overall: 100 });

      setStagedRegistrationData(null);

      // Delay slightly for UX so user sees 100%
      await new Promise((resolve) => setTimeout(resolve, 500));
      setRegistrationPhase('IDLE');
    } catch (error) {
      setRegistrationPhase('IDLE');
      // Ensure any orphaned intervals are cleared
      setRegistrationProgress({ generation: 0, sync: 0, overall: 0 });
      throw error;
    }
  }

  async function checkEmailAvailability(email: string): Promise<boolean> {
    try {
      const response = await api.post('/auth/check-email', { email });
      return response.data?.data?.available ?? response.data?.available ?? true;
    } catch (error) {
      console.error('[auth] Check email failed:', error);
      return true; // Default to true if check fails
    }
  }

  async function signOut() {
    const token = await storage.getItem('refreshToken');
    if (token) {
      try {
        await api.post('/auth/logout', { token });
      } catch (error: any) {
        if (error.response?.status === 404) {
          console.info('[auth] Logout endpoint not found on server, proceeding with local logout');
        } else {
          console.warn('[auth] Logout failed on server:', error.message);
        }
      }
    }
    await storage.deleteItem('accessToken');
    await storage.deleteItem('refreshToken');
    await localDbService.clearDatabase(db);
    setUser(null);
    router.replace('/(auth)/signin');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isSyncing,
        syncProgress,
        registrationPhase,
        registrationProgress,
        signIn,
        signUp,
        signOut,
        refreshUser: checkAuth,
        completeRegistration,
        checkEmailAvailability,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
