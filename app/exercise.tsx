import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { formatTime } from '@/lib/utils';
import { WorkoutSession, ExerciseData, ExerciseSet } from '@/types';
import ExerciseScreen from '@/components/excercise/ExerciseScreen';
import { useAuth } from '@/context/auth';
import { useLocalData } from '@/hooks/useLocalData';
import { localDbService } from '@/services/localDbService';
import {
  mapWorkoutSession,
  mapWorkoutSessionWithProgress,
  mapLocalSessionToWorkout,
} from '@/utils/workoutMapper';
import { logService } from '@/services/logService';
import { workoutService } from '@/services/workoutService';
import { dailyActivityService } from '@/services/dailyActivityService';
import api from '@/lib/api';
import { Text } from '@/components/ui/text';
import { TouchableOpacity } from 'react-native';
import { getNextMidnight, isPausedWorkoutExpired } from '@/utils/workoutPauseHelper';
import { debounce } from '@/utils/debounce';

export default function ExercisePage() {
  const { user } = useAuth();
  const db = useSQLiteContext();
  const {
    getActiveSession,
    sync,
    getPausedWorkout,
    savePausedWorkout,
    clearPausedWorkout,
    getActiveWorkoutSession,
    saveActiveWorkoutSession,
    clearActiveWorkoutSession,
    getNextWorkoutSession,
    getExerciseById,
    updateActiveWorkoutState,
    checkActiveSessionExpiry,
  } = useLocalData();
  const [workoutSeconds, setWorkoutSeconds] = useState(0);
  const [restSeconds, setRestSeconds] = useState(60);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [rawSession, setRawSession] = useState<any>(null);
  const [status, setStatus] = useState<Record<string, 'finished' | 'unfinished'>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [diag, setDiag] = useState<any>({ local: 'pending', sync: 'pending', api: 'pending' });
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [completedExerciseIds, setCompletedExerciseIds] = useState<string[]>([]);

  // Accuracy Tracking
  const [sessionLogs, setSessionLogs] = useState<any[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatRef = useRef<any>(null);
  const isMounted = useRef(true);

  // STABLE STATE REF FOR PERSISTENCE
  // This prevents the debounced auto-save from being recreated and cancelled on every render
  const stateRef = useRef({
    session,
    rawSession,
    workoutSeconds,
    restSeconds,
    status,
    sessionLogs,
    startTime,
    currentExerciseIndex,
    completedExerciseIds,
  });

  useEffect(() => {
    stateRef.current = {
      session,
      rawSession,
      workoutSeconds,
      restSeconds,
      status,
      sessionLogs,
      startTime,
      currentExerciseIndex,
      completedExerciseIds,
    };
  }, [
    session,
    rawSession,
    workoutSeconds,
    restSeconds,
    status,
    sessionLogs,
    startTime,
    currentExerciseIndex,
    completedExerciseIds,
  ]);

  // Restore paused workout if exists
  const restorePausedWorkout = useCallback(async () => {
    try {
      const paused = await getPausedWorkout();

      if (!paused) return null;

      // Check expiration
      if (isPausedWorkoutExpired(paused.expiresAt)) {
        console.log('[Exercise] Paused workout expired, clearing...');
        await clearPausedWorkout();
        return null;
      }

      // Restore state
      const state = paused.workoutState;

      // Use progress-aware mapper to filter out completed exercises
      const completedIds = state.completedExerciseIds || [];
      const currentExId = state.currentExerciseId || paused.session.exercises?.[0]?.id;
      const savedSets = session?.currentExercise?.sets || state.currentExerciseSets;

      const mappedSession = mapWorkoutSessionWithProgress(
        paused.session,
        completedIds,
        currentExId,
        savedSets
      );

      if (mappedSession) {
        setSession(mappedSession);
        setWorkoutSeconds(state.workoutSeconds || 0);
        setRestSeconds(state.restSeconds || 60);
        setStatus(state.status || {});
        setSessionLogs(state.sessionLogs || []);
        setStartTime(state.startTime || null);
        setCurrentExerciseIndex(state.currentExerciseIndex || 0);
        setCompletedExerciseIds(completedIds);

        console.log('[Exercise] Restored paused workout from', paused.pausedAt);
        console.log('[Exercise] Completed exercises:', completedIds);
        console.log('[Exercise] Current exercise:', mappedSession.currentExercise.name);
        Alert.alert('Workout Resumed', 'Continuing from where you left off.');
        return state;
      }
    } catch (error) {
      console.error('[Exercise] Failed to restore paused workout:', error);
    }
    return null;
  }, [getPausedWorkout, clearPausedWorkout]);

  const hydrateLocalMetadata = useCallback(
    async (mappedSession: WorkoutSession) => {
      try {
        console.log('[Exercise] Hydrating metadata from local DB...');
        // Hydrate current exercise
        if (mappedSession.currentExercise && mappedSession.currentExercise.id) {
          const exId = mappedSession.currentExercise.id.split('-')[0];
          const localEx = await getExerciseById(exId);
          if (localEx) {
            mappedSession.currentExercise.image =
              localEx.gifUrl || localEx.gif_url || mappedSession.currentExercise.image;
            mappedSession.currentExercise.instructions =
              localEx.instructions || mappedSession.currentExercise.instructions;
            mappedSession.currentExercise.muscles =
              localEx.primary_muscles ||
              localEx.primaryMuscles ||
              localEx.muscles ||
              mappedSession.currentExercise.muscles;
          }
        }

        // Hydrate upcoming
        for (const ex of mappedSession.upcomingExercises) {
          const exId = ex.id.split('-')[0];
          const localEx = await getExerciseById(exId);
          if (localEx) {
            ex.image = localEx.gifUrl || localEx.gif_url || ex.image;
            ex.instructions = localEx.instructions || ex.instructions;
            ex.muscles =
              localEx.primary_muscles || localEx.primaryMuscles || localEx.muscles || ex.muscles;
          }
        }
        return mappedSession;
      } catch (err) {
        console.error('[Exercise] Hydration failed:', err);
        return mappedSession;
      }
    },
    [getExerciseById]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    const d = {
      local: 'searching',
      sync: 'pending',
      api: 'pending',
      paused: 'checking',
      error: null,
    };
    setDiag(d);

    try {
      // 1. Check for active local session first (Truly Local-First)
      const activeLocal = await getActiveWorkoutSession();
      if (activeLocal) {
        console.log('[Exercise] Found active local session, resuming...');
        const state = activeLocal.workoutState;

        // Check if saved session is already mapped UI object or raw data
        const savedSession = activeLocal.session;
        const isAlreadyMapped = !!savedSession.currentExercise;
        console.log('[Exercise] Restoration Data:', {
          isAlreadyMapped,
          hasRaw: !!activeLocal.rawSession,
          currentId: state.currentExerciseId,
          completedCount: state.completedExerciseIds?.length,
          savedSetsCount: state.currentExerciseSets?.length
        });
        let mappedSession: WorkoutSession | null = null;

        // 1. Check if we have raw session and state to re-map (Best for Sync/AutoSave accuracy)
        if (activeLocal.rawSession && state) {
          console.log('[Exercise] Re-mapping session from raw data and current state...');
          mappedSession = mapWorkoutSessionWithProgress(
            activeLocal.rawSession || savedSession,
            state.completedExerciseIds || [],
            state.currentExerciseId,
            state.currentExerciseSets
          );
        } else if (isAlreadyMapped) {
          console.log('[Exercise] Using pre-mapped UI session (no raw data)');
          mappedSession = savedSession;
        } else {
          console.log('[Exercise] Mapping from raw session data...');
          mappedSession = mapWorkoutSessionWithProgress(
            savedSession,
            state.completedExerciseIds || [],
            state.currentExerciseId,
            state.currentExerciseSets
          );
        }

        if (mappedSession) {
          console.log('[Exercise] Restoration mapped successfully. Current Ex:', mappedSession.currentExercise?.name, 'ID:', mappedSession.currentExercise?.id);
          // HYDRATE
          mappedSession = await hydrateLocalMetadata(mappedSession);

          setSession(mappedSession);
          // Always try to keep the raw session if we can.
          // If it was already mapped, 'activeLocal.rawSession' might be null,
          // but 'activeLocal.session' would then be the mapped version.
          setRawSession(activeLocal.rawSession || (!isAlreadyMapped ? savedSession : null));
          setCompletedExerciseIds(state.completedExerciseIds || []);

          console.log('[Exercise] Restoration summary:', {
            exercise: mappedSession.currentExercise.name,
            setsCount: mappedSession.currentExercise.sets.length,
            completedSets: mappedSession.currentExercise.sets.filter(s => s.isCompleted).length
          });

          d.local = 'restored (active_local)';
          setDiag({ ...d });
          setLoading(false);
          return;
        }
      }

      // 2. No local session, fallback to old paused_workout (Compatibility)
      const restored = await restorePausedWorkout();
      if (restored) {
        d.paused = 'restored';
        setDiag({ ...d });
        setLoading(false);
        return;
      }

      // 3. No local active session, try to get "Today's Workout" from Local Plan (NEW)
      console.log("[Exercise] Checking for today's workout from local plans...");
      const localDaily = await getNextWorkoutSession();
      if (localDaily) {
        console.log("[Exercise] Found today's workout in local plan:", localDaily.day);
        let mapped = mapLocalSessionToWorkout(localDaily, localDaily.exerciseLibrary);
        if (mapped) {
          // HYDRATE
          mapped = await hydrateLocalMetadata(mapped);

          setSession(mapped);
          setRawSession(localDaily);

          // Initialize active session
          const initialState = {
            id: `active_${localDaily.id || 'day' + localDaily.day}`,
            sessionId: localDaily.id || `day${localDaily.day}`,
            session: localDaily,
            workoutState: {
              workoutSeconds: 0,
              restSeconds: 60,
              status: {},
              sessionLogs: [],
              startTime: Date.now(),
              currentExerciseIndex: 0,
              completedExerciseIds: [],
              currentExerciseId: mapped.currentExercise.id,
              currentExerciseSets: mapped.currentExercise.sets.map((s, idx) =>
                idx === 0 ? { ...s, startTime: Date.now() } : s
              ),
            },
          };

          await saveActiveWorkoutSession(initialState);
          d.local = `found (daily_${localDaily.day})`;
          setDiag({ ...d });
          setLoading(false);
          return;
        }
      }

      // 4. No local or paused workout, fetch from backend (First Time Start)
      console.log('[Exercise] No local session found, syncing from backend for initial fetch...');
      await sync();

      const remote = await getActiveSession();
      if (remote) {
        let mapped = mapWorkoutSession(remote);
        if (mapped) {
          // HYDRATE
          mapped = await hydrateLocalMetadata(mapped);

          setSession(mapped);
          setRawSession(remote);

          // CRITICAL: Save to active_workout_session immediately so next time we load from local
          const initialState = {
            id: `active_${remote.id}`,
            sessionId: remote.id,
            session: remote,
            workoutState: {
              workoutSeconds: 0,
              restSeconds: 60,
              status: {},
              sessionLogs: [],
              startTime: Date.now(),
              currentExerciseIndex: 0,
              completedExerciseIds: [],
              currentExerciseId: mapped.currentExercise.id,
              currentExerciseSets: mapped.currentExercise.sets.map((s, idx) =>
                idx === 0 ? { ...s, startTime: Date.now() } : s
              ),
            },
          };
          // Update mapped session too
          mapped.currentExercise.startTime = Date.now();
          mapped.currentExercise.sets[0].startTime = Date.now();

          await saveActiveWorkoutSession(initialState);

          d.local = 'found (initial fetch)';
          setDiag({ ...d });
          setLoading(false);
          return;
        }
      }

      // 4. Final API Fallback
      const apiRes = await workoutService.getActiveSession();
      if (apiRes && apiRes.success && apiRes.data.session) {
        let mapped = mapWorkoutSession(apiRes.data.session);
        if (mapped) {
          // HYDRATE
          mapped = await hydrateLocalMetadata(mapped);

          setSession(mapped);
          // Also save here
          await saveActiveWorkoutSession({
            id: `active_${apiRes.data.session.id}`,
            sessionId: apiRes.data.session.id,
            session: apiRes.data.session,
            workoutState: {
              workoutSeconds: 0,
              restSeconds: 60,
              status: {},
              sessionLogs: [],
              startTime: Date.now(),
              currentExerciseIndex: 0,
              completedExerciseIds: [],
              currentExerciseId: mapped.currentExercise.id,
              currentExerciseSets: mapped.currentExercise.sets.map((s, idx) =>
                idx === 0 ? { ...s, startTime: Date.now() } : s
              ),
            },
          });
          // Update local state too
          mapped.currentExercise.startTime = Date.now();
          mapped.currentExercise.sets[0].startTime = Date.now();
        }
      }
    } catch (error: any) {
      console.error('Failed to load exercise session:', error);
      setDiag({ ...d, error: error.message });
    } finally {
      setLoading(false);
    }
  }, [
    getActiveWorkoutSession,
    getActiveSession,
    sync,
    restorePausedWorkout,
    saveActiveWorkoutSession,
    checkActiveSessionExpiry,
    hydrateLocalMetadata,
  ]);

  // Periodic persistence (Heartbeat) - Save every 60s
  useEffect(() => {
    if (session && !loading) {
      heartbeatRef.current = setInterval(async () => {
        console.log('[Exercise] Heartbeat persistence...');
        await updateActiveWorkoutState({
          workoutSeconds,
          restSeconds,
          status,
          sessionLogs,
          startTime,
          currentExerciseIndex,
          completedExerciseIds,
          currentExerciseId: session.currentExercise.id,
          currentExerciseSets: session.currentExercise.sets,
        });
      }, 60000); // 1 minute
    }

    return () => {
      isMounted.current = false;
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [
    session,
    loading,
    workoutSeconds,
    restSeconds,
    status,
    sessionLogs,
    startTime,
    currentExerciseIndex,
    completedExerciseIds,
  ]);

  // Check for Expiry on mount/focus
  useEffect(() => {
    const checkExpiry = async () => {
      const isExpired = await checkActiveSessionExpiry(4); // 4 hours
      if (isExpired) {
        console.log('[Exercise] Active session expired (>4h inactivity). Clearing...');
        Alert.alert(
          'Session Expired',
          'Your previous session has expired due to inactivity. Starting fresh.',
          [{ text: 'OK', onPress: () => clearActiveWorkoutSession() }]
        );
        router.back();
      }
    };

    checkExpiry();
  }, [checkActiveSessionExpiry, clearActiveWorkoutSession]);

  useEffect(() => {
    loadData();
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const autoSaveWorkout = useCallback(async () => {
    const {
      session: latestSession,
      workoutSeconds: latestWorkoutSeconds,
      restSeconds: latestRestSeconds,
      status: latestStatus,
      sessionLogs: latestSessionLogs,
      startTime: latestStartTime,
      currentExerciseIndex: latestCurrentExerciseIndex,
      completedExerciseIds: latestCompletedExerciseIds,
    } = stateRef.current;

    if (!latestSession || !isMounted.current) return;

    try {
      const workoutState = {
        workoutSeconds: latestWorkoutSeconds,
        restSeconds: latestRestSeconds,
        status: latestStatus,
        sessionLogs: latestSessionLogs,
        startTime: latestStartTime,
        currentExerciseIndex: latestCurrentExerciseIndex,
        completedExerciseIds: latestCompletedExerciseIds,
        currentExerciseId: latestSession.currentExercise.id,
        currentExerciseSets: latestSession.currentExercise.sets,
        isAutoSave: true,
      };

      console.log('[AutoSave] Snapshot:', {
        ex: latestSession.currentExercise.name,
        sets: latestSession.currentExercise.sets.filter(s => s.isCompleted).length
      });

      await updateActiveWorkoutState(workoutState);
      if (isMounted.current) {
        console.log('[AutoSave] Active session updated locally via Snapshot');
      }
    } catch (error) {
      if (isMounted.current) {
        console.error('[AutoSave] Snapshot save failed:', error);
      }
    }
  }, [updateActiveWorkoutState]); // DEPENDS ONLY ON STABLE updateActiveWorkoutState

  // Debounced auto-save (500ms delay)
  const debouncedAutoSave = useMemo(() => debounce(autoSaveWorkout, 500), [autoSaveWorkout]);

  // Cleanup debounced timer on unmount
  useEffect(() => {
    return () => {
      debouncedAutoSave.cancel();
    };
  }, [debouncedAutoSave]);

  const handlePause = useCallback(async () => {
    if (!session) return;

    // Cancel any pending auto-saves to prevent race conditions
    debouncedAutoSave.cancel();

    setSaving(true);
    try {
      const sessionId = rawSession?.planId || session.id || `local_session_${Date.now()}`;
      const activeState = {
        id: `active_${sessionId}`,
        sessionId: sessionId,
        session: session,
        rawSession: rawSession,
        workoutState: {
          workoutSeconds,
          restSeconds,
          status,
          sessionLogs,
          startTime,
          currentExerciseIndex,
          completedExerciseIds,
          currentExerciseId: session.currentExercise.id,
          currentExerciseSets: session.currentExercise.sets,
          isAutoSave: false, // Flag as manual pause
        },
      };

      await saveActiveWorkoutSession(activeState);

      // Navigate immediately without blocking alert
      router.replace('/workout');
    } catch (error) {
      console.error('Failed to pause workout', error);
      Alert.alert('Error', 'Failed to pause workout. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [
    session,
    workoutSeconds,
    restSeconds,
    status,
    sessionLogs,
    startTime,
    currentExerciseIndex,
    completedExerciseIds,
    saveActiveWorkoutSession,
    rawSession,
    debouncedAutoSave,
  ]);

  const handleFinish = useCallback(async () => {
    if (!user || !session || !db) return; // Note: db is from useSQLiteContext

    // Cancel any pending auto-saves
    debouncedAutoSave.cancel();

    setSaving(true);
    try {
      const finishTime = Date.now();
      const finalDuration = startTime
        ? Math.max(1, Math.floor((finishTime - startTime) / 60000))
        : Math.floor(workoutSeconds / 60);

      // Collect current exercise
      const currentLog = {
        workoutExerciseId: session.currentExercise.id,
        duration:
          session.currentExercise.duration ||
          (session.currentExercise.startTime
            ? Math.round((Date.now() - session.currentExercise.startTime) / 1000)
            : 0),
        sets: session.currentExercise.sets.map((s, i) => ({
          setNumber: i + 1,
          weight: s.weight,
          reps: s.reps,
          isPR: false,
          duration:
            s.duration ||
            (s.startTime && s.isCompleted ? Math.round((Date.now() - s.startTime) / 1000) : 0),
          restDuration: s.restDuration,
        })),
      };

      const payload = {
        planId: rawSession.planId || session.id, // Fallback to id if planId is missing in UI model
        week: rawSession.week || 1,
        day: rawSession.dayNumber || rawSession.day || 1,
        startedAt: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
        completedAt: new Date(finishTime).toISOString(),
        notes: `Completed via mobile app. Duration: ${finalDuration}m. ${rawSession?.notes || ''}`,
        exercises: [...sessionLogs, currentLog].map((ex) => ({
          exerciseId: ex.workoutExerciseId || ex.exerciseId,
          timeSpentSec: ex.duration || 0,
          sets: ex.sets.map((s: any, idx: number) => ({
            setIndex: s.setNumber || idx + 1,
            weight: s.weight || 0,
            reps: s.reps || 0,
            rpe: s.rpe || 8, // Default RPE 8 if not tracked
          })),
        })),
      };

      // 1. ADD TO LOCAL SYNC QUEUE
      console.log('[Exercise] Adding workout to sync queue...');
      await localDbService.addToSyncQueue(db, payload);

      // 1.1 OPTIMISTIC UPDATE TO TODAY'S STATS
      console.log("[Exercise] Performing optimistic update for today's stats...");
      const estimatedCalories = finalDuration * 7;
      const exercisesCount = sessionLogs.length + 1;
      await dailyActivityService.updateTodayStats(db, finalDuration, 1, estimatedCalories, exercisesCount);

      // 2. CLEAR LOCAL STATE IMMEDIATELY
      await clearActiveWorkoutSession();
      await clearPausedWorkout();

      // 3. NAVIGATE IMMEDIATELY
      router.replace('/');

      // 4. TRIGGER BACKGROUND SYNC (fire and forget)
      sync().catch((error) => console.error('[Exercise] Background sync failed:', error));
    } catch (error) {
      console.error('Failed to finish workout locally', error);
      Alert.alert('Error', 'Failed to save workout. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [
    user,
    session,
    workoutSeconds,
    sessionLogs,
    startTime,
    clearActiveWorkoutSession,
    clearPausedWorkout,
    sync,
    db,
  ]);

  const handleSetComplete = useCallback(
    (setId: number) => {
      if (!session) return;

      // Set Start Time on first action
      if (!startTime) setStartTime(Date.now());

      setSession((prev) => {
        if (!prev) return null;

        const now = Date.now();
        const updatedSets = prev.currentExercise.sets.map((s, idx) => {
          if (s.id === setId) {
            const setDuration = s.startTime ? Math.round((now - s.startTime) / 1000) : 0;
            return { ...s, isCompleted: true, duration: setDuration };
          }
          // Set startTime for the next set if this was the set just before it
          const currentSetIndex = prev.currentExercise.sets.findIndex((set) => set.id === setId);
          if (idx === currentSetIndex + 1 && !s.startTime) {
            return { ...s, startTime: now };
          }
          return s;
        });

        const completedCount = updatedSets.filter((s) => s.isCompleted).length;
        const allCompleted = completedCount === updatedSets.length;
        const shouldActivateRest = !allCompleted;

        if (allCompleted) {
          prev.currentExercise.duration = prev.currentExercise.startTime
            ? Math.round((now - prev.currentExercise.startTime) / 1000)
            : 0;

          setStatus((prevStatus) => ({
            ...prevStatus,
            [prev.currentExercise.name]: 'finished',
          }));
        }

        if (shouldActivateRest) {
          setRestSeconds(60);
          // Store rest duration in the completed set
          const setIndex = updatedSets.findIndex((s) => s.id === setId);
          if (setIndex !== -1) {
            updatedSets[setIndex].restDuration = 60; // Initial rest setting
          }
        }

        return {
          ...prev,
          currentExercise: {
            ...prev.currentExercise,
            sets: updatedSets,
            completedSets: completedCount,
          },
          restTimer: {
            ...prev.restTimer,
            isActive: shouldActivateRest,
          },
        };
      });

      // Auto-save after set completion (debounced)
      setTimeout(() => debouncedAutoSave(), 0);
    },
    [session, startTime, debouncedAutoSave]
  );

  const handleSetUpdate = useCallback(
    (setId: number, updates: Partial<ExerciseSet>) => {
      setSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          currentExercise: {
            ...prev.currentExercise,
            sets: prev.currentExercise.sets.map((s) => (s.id === setId ? { ...s, ...updates } : s)),
          },
        };
      });

      // Auto-save after set update
      setTimeout(() => debouncedAutoSave(), 0);
    },
    [debouncedAutoSave]
  );

  const handleAddSet = useCallback(() => {
    setSession((prev) => {
      if (!prev) return null;
      const newSetId = Math.max(...prev.currentExercise.sets.map((s) => s.id), 0) + 1;
      return {
        ...prev,
        currentExercise: {
          ...prev.currentExercise,
          sets: [
            ...prev.currentExercise.sets,
            { id: newSetId, weight: 0, reps: 10, isCompleted: false },
          ],
          totalSets: (prev.currentExercise.totalSets || 0) + 1,
        },
      };
    });

    // Auto-save after set added
    setTimeout(() => debouncedAutoSave(), 0);
  }, [debouncedAutoSave]);

  const handleTimerAdjust = useCallback((adjustment: number) => {
    setRestSeconds((prev) => Math.max(0, prev + adjustment));
  }, []);

  const handleSkipRest = useCallback(() => {
    setRestSeconds(0);
    setSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        restTimer: {
          ...prev.restTimer,
          isActive: false,
        },
      };
    });
  }, []);

  const handleExerciseSelect = useCallback(
    (exerciseId: string) => {
      setSession((prev) => {
        if (!prev) return null;

        // Save current exercise to logs before switching
        const currentLog = {
          workoutExerciseId: prev.currentExercise.id,
          duration: prev.currentExercise.duration || 0,
          sets: prev.currentExercise.sets.map((s, i) => ({
            setNumber: i + 1,
            weight: s.weight,
            reps: s.reps,
            isPR: false,
            duration: s.duration,
            restDuration: s.restDuration,
          })),
        };

        setSessionLogs((old) => {
          const existing = old.findIndex(
            (l) => l.workoutExerciseId === currentLog.workoutExerciseId
          );
          if (existing >= 0) {
            const updated = [...old];
            updated[existing] = currentLog; // Replace with latest sets
            return updated;
          }
          return [...old, currentLog];
        });

        // Track completed exercise ID
        let updatedCompletedIds = [...completedExerciseIds];
        if (!updatedCompletedIds.includes(prev.currentExercise.id)) {
          console.log('[Exercise] Marking exercise as completed:', prev.currentExercise.id);
          updatedCompletedIds.push(prev.currentExercise.id);
          setCompletedExerciseIds(updatedCompletedIds);
        }

        const exerciseIndex = prev.upcomingExercises.findIndex((ex) => ex.id === exerciseId);
        if (exerciseIndex >= 0) {
          const upcoming = prev.upcomingExercises[exerciseIndex];
          const newCurrent: ExerciseData = {
            ...upcoming,
            startTime: Date.now(),
            sets: Array.from({ length: upcoming.totalSets || 3 }).map((_, i) => ({
              id: i + 1,
              weight: 0,
              reps: 10,
              isCompleted: false,
              startTime: i === 0 ? Date.now() : undefined,
            })),
            completedSets: 0,
          };

          setStatus((prevStatus) => {
            const nextStatus = { ...prevStatus, [newCurrent.name]: 'unfinished' as const };

            // CRITICAL: Immediate persistence of state change!
            console.log('[Exercise] Forcing immediate state save on exercise switch to:', exerciseId);
            updateActiveWorkoutState({
              workoutSeconds,
              restSeconds,
              status: nextStatus,
              sessionLogs: [...sessionLogs, currentLog],
              startTime,
              currentExerciseIndex: currentExerciseIndex + 1,
              completedExerciseIds: updatedCompletedIds,
              currentExerciseId: exerciseId,
              currentExerciseSets: newCurrent.sets,
            }).catch(err => console.error('[Exercise] Failed to persist switch:', err));

            return nextStatus;
          });

          return {
            ...prev,
            currentExercise: newCurrent,
            upcomingExercises: prev.upcomingExercises.filter((_, i) => i !== exerciseIndex),
            restTimer: {
              ...prev.restTimer,
              isActive: false,
            },
          };
        }
        return prev;
      });

      // Auto-save after exercise change (debounced)
      setTimeout(() => debouncedAutoSave(), 0);
    },
    [debouncedAutoSave]
  );

  const handleExerciseRemove = useCallback(
    (exerciseId: string) => {
      setSession((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          upcomingExercises: prev.upcomingExercises.filter((ex) => ex.id !== exerciseId),
        };
      });
      setStatus((prevStatus) => {
        const newStatus = { ...prevStatus };
        delete newStatus[exerciseId];
        return newStatus;
      });
      // Auto-save after exercise removal
      setTimeout(() => debouncedAutoSave(), 0);
    },
    [debouncedAutoSave]
  );

  const handleExerciseRename = useCallback((exerciseId: string, newName: string) => {
    setSession((prev) => {
      if (!prev) return null;
      if (prev.currentExercise.id === exerciseId) {
        setStatus((prevStatus) => {
          const newStatus = { ...prevStatus };
          newStatus[newName] = newStatus[prev.currentExercise.name] || 'unfinished';
          delete newStatus[prev.currentExercise.name];
          return newStatus;
        });
        return {
          ...prev,
          currentExercise: {
            ...prev.currentExercise,
            name: newName,
          },
        };
      }
      return {
        ...prev,
        upcomingExercises: prev.upcomingExercises.map((ex) =>
          ex.id === exerciseId ? { ...ex, name: newName } : ex
        ),
      };
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    setSession((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        currentTime: formatTime(workoutSeconds),
        restTimer: {
          ...prev.restTimer,
          currentTime: formatTime(restSeconds),
        },
      };
    });
  }, [workoutSeconds, restSeconds]);

  useEffect(() => {
    const interval = setInterval(() => {
      setWorkoutSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!session?.restTimer.isActive || restSeconds <= 0) return;
    const interval = setInterval(() => {
      setRestSeconds((prev) => {
        if (prev <= 1) {
          setSession((current) => {
            if (!current) return null;
            return {
              ...current,
              restTimer: {
                ...current.restTimer,
                isActive: false,
              },
            };
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [session?.restTimer.isActive, restSeconds]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-900">
        <StatusBar style="light" />
        <ActivityIndicator color="#0070F0" size="large" />
        <Text className="mt-4 text-white">Loading session...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-900 px-6">
        <StatusBar style="light" />
        <Text className="mb-2 text-xl font-bold text-white">No Active Session</Text>
        <Text className="mb-6 text-center text-gray-400">
          You don't have an active workout session at the moment. Generate or choose a plan to
          start!
        </Text>

        <View className="mb-8 w-full rounded-2xl border border-white/10 bg-white/5 p-4">
          <Text className="mb-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            Diagnostic Info
          </Text>
          <Text className="text-xs text-zinc-400">User: {user?.email || 'Guest'}</Text>
          <Text className="mt-1 text-xs text-zinc-400">Ping (/yo): {diag.ping}</Text>
          <Text className="mt-1 text-xs text-zinc-400">Route Test (/test): {diag.routeTest}</Text>
          <Text className="mt-1 text-xs text-zinc-400">Local DB: {diag.local}</Text>
          <Text className="mt-1 text-xs text-zinc-400">Sync: {diag.sync}</Text>
          <Text className="mt-1 text-xs text-zinc-400">API Fallback: {diag.api}</Text>
          {diag.error && <Text className="mt-2 text-xs text-red-400">Error: {diag.error}</Text>}
        </View>

        <TouchableOpacity
          onPress={loadData}
          className="mb-3 w-full rounded-2xl bg-emerald-500 py-4 shadow-lg shadow-emerald-500/20">
          <Text className="text-center font-bold text-black">Sync & Refresh</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.replace('/')}
          className="w-full rounded-2xl bg-zinc-800 py-4">
          <Text className="text-center font-bold text-white">Go to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-900">
      <StatusBar style="light" />
      <ExerciseScreen
        session={session}
        onBack={handleBack}
        onFinish={handleFinish}
        onPause={handlePause}
        onSetComplete={handleSetComplete}
        onSetUpdate={handleSetUpdate}
        onAddSet={handleAddSet}
        onTimerAdjust={handleTimerAdjust}
        onSkipRest={handleSkipRest}
        onExerciseSelect={handleExerciseSelect}
        onExerciseRemove={handleExerciseRemove}
        onExerciseRename={handleExerciseRename}
        status={status}
        saving={saving}
      />
    </View>
  );
}
