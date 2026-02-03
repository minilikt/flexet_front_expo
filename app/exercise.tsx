import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { formatTime } from '@/lib/utils';
import { WorkoutSession, ExerciseData, ExerciseSet } from '@/types';
import ExerciseScreen from '@/components/excercise/ExerciseScreen';
import { useAuth } from '@/context/auth';
import { useLocalData } from '@/hooks/useLocalData';
import { mapWorkoutSession } from '@/utils/workoutMapper';
import { logService } from '@/services/logService';
import { workoutService } from '@/services/workoutService';
import api from '@/lib/api';
import { Text } from '@/components/ui/text';
import { TouchableOpacity } from 'react-native';

export default function ExercisePage() {
  const { user } = useAuth();
  const { getActiveSession, sync } = useLocalData();
  const [workoutSeconds, setWorkoutSeconds] = useState(0);
  const [restSeconds, setRestSeconds] = useState(60);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [status, setStatus] = useState<Record<string, 'finished' | 'unfinished'>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [diag, setDiag] = useState<any>({ local: 'pending', sync: 'pending', api: 'pending' });

  // Accuracy Tracking
  const [sessionLogs, setSessionLogs] = useState<any[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const d = {
      local: 'searching',
      sync: 'pending',
      api: 'pending',
      ping: 'pending',
      routeTest: 'pending',
      error: null
    };
    setDiag(d);

    try {
      // 0. Connection Ping
      try {
        const pingRes = await api.get('/yo');
        d.ping = pingRes.data.message || 'Connected';
      } catch (e: any) {
        d.ping = 'Failed: ' + (e.response?.status || e.message);
      }
      setDiag({ ...d });

      // 0.1 Route Test
      try {
        const testRes = await api.get('/workout/test');
        d.routeTest = testRes.data.message || 'Route OK';
      } catch (e: any) {
        d.routeTest = 'Failed: ' + (e.response?.status || e.message);
      }
      setDiag({ ...d });

      // 1. Load Local
      const local = await getActiveSession();
      if (local) {
        const mapped = mapWorkoutSession(local);
        if (mapped) {
          setSession(mapped);
          setDiag({ ...d, local: 'found' });
          setLoading(false);
          // Still sync in background
          sync().catch(console.error);
          return;
        }
      }
      d.local = 'empty';
      setDiag({ ...d });

      // 2. Sync
      d.sync = 'syncing';
      setDiag({ ...d });
      await sync();
      d.sync = 'done';
      setDiag({ ...d });

      // 3. Retry Local after sync
      const remote = await getActiveSession();
      if (remote) {
        const mapped = mapWorkoutSession(remote);
        if (mapped) {
          setSession(mapped);
          d.local = 'found (after sync)';
          setDiag({ ...d });
          setLoading(false);
          return;
        }
      }

      // 4. API Direct Fallback
      d.api = 'checking /workout/session ...';
      setDiag({ ...d });

      let apiRes;
      try {
        apiRes = await workoutService.getActiveSession();
      } catch (e: any) {
        d.api = `Session 404, trying active-session... (${e.message})`;
        setDiag({ ...d });
        // Bruteforce fallback to alternative route
        const altRes = await api.get('/workout/active-session');
        apiRes = altRes.data;
      }

      if (apiRes && apiRes.success && apiRes.data.session) {
        const mapped = mapWorkoutSession(apiRes.data.session);
        if (mapped) {
          setSession(mapped);
          d.api = 'found (fallback worked)';
          setDiag({ ...d });
        }
      } else {
        d.api = (apiRes && apiRes.message) || 'No session found in plan';
        setDiag({ ...d });
      }

    } catch (error: any) {
      console.error('Failed to load exercise session:', error);
      setDiag({ ...d, error: error.message });
    } finally {
      setLoading(false);
    }
  }, [getActiveSession, sync, session]);

  useEffect(() => {
    loadData();
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleFinish = useCallback(async () => {
    if (!user || !session) return;
    setSaving(true);
    try {
      const finishTime = Date.now();
      const finalDuration = startTime ? Math.max(1, Math.floor((finishTime - startTime) / 60000)) : Math.floor(workoutSeconds / 60);

      // Collect current exercise
      const currentLog = {
        workoutExerciseId: session.currentExercise.id,
        sets: session.currentExercise.sets.map((s, i) => ({
          setNumber: i + 1,
          weight: s.weight,
          reps: s.reps,
          isPR: false
        }))
      };

      const payload = {
        sessionId: session.id,
        durationMinutes: finalDuration,
        perceivedDifficulty: 7,
        notes: `Completed via mobile app. Active duration: ${finalDuration}m`,
        exercises: [...sessionLogs, currentLog]
      };

      await logService.submitSession(payload);

      // Sync new state from backend (which should now return Tuesday as the active session)
      await sync();

      router.replace('/');
    } catch (error) {
      console.error('Failed to save workout', error);
      alert('Failed to save workout. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [user, session, workoutSeconds]);

  const handleSetComplete = useCallback((setId: number) => {
    if (!session) return;

    // Set Start Time on first action
    if (!startTime) setStartTime(Date.now());

    setSession(prev => {
      if (!prev) return null;
      const updatedSets = prev.currentExercise.sets.map(set =>
        set.id === setId ? { ...set, isCompleted: !set.isCompleted } : set
      );
      const completedSets = updatedSets.filter(s => s.isCompleted).length;

      const shouldActivateRest = setId === updatedSets.find(s => !s.isCompleted)?.id;

      if (completedSets === updatedSets.length) {
        setStatus(prevStatus => ({
          ...prevStatus,
          [prev.currentExercise.name]: 'finished',
        }));
      }

      return {
        ...prev,
        currentExercise: {
          ...prev.currentExercise,
          sets: updatedSets,
          completedSets
        },
        restTimer: shouldActivateRest ? {
          ...prev.restTimer,
          isActive: true
        } : prev.restTimer
      };
    });
  }, [session, startTime]);

  const handleSetUpdate = useCallback((setId: number, updates: Partial<ExerciseSet>) => {
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        currentExercise: {
          ...prev.currentExercise,
          sets: prev.currentExercise.sets.map(s =>
            s.id === setId ? { ...s, ...updates } : s
          )
        }
      };
    });
  }, []);


  const handleAddSet = useCallback(() => {
    setSession(prev => {
      if (!prev) return null;
      const newSetId = Math.max(...prev.currentExercise.sets.map(s => s.id), 0) + 1;
      return {
        ...prev,
        currentExercise: {
          ...prev.currentExercise,
          sets: [
            ...prev.currentExercise.sets,
            { id: newSetId, weight: 0, reps: 10, isCompleted: false }
          ],
          totalSets: (prev.currentExercise.totalSets || 0) + 1
        }
      };
    });
  }, []);

  const handleTimerAdjust = useCallback((adjustment: number) => {
    setRestSeconds(prev => Math.max(0, prev + adjustment));
  }, []);

  const handleSkipRest = useCallback(() => {
    setRestSeconds(0);
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        restTimer: {
          ...prev.restTimer,
          isActive: false
        }
      };
    });
  }, []);

  const handleExerciseSelect = useCallback((exerciseId: string) => {
    setSession(prev => {
      if (!prev) return null;

      // Save current exercise to logs before switching
      const currentLog = {
        workoutExerciseId: prev.currentExercise.id,
        sets: prev.currentExercise.sets.map((s, i) => ({
          setNumber: i + 1,
          weight: s.weight,
          reps: s.reps,
          isPR: false
        }))
      };

      setSessionLogs(old => {
        const existing = old.findIndex(l => l.workoutExerciseId === currentLog.workoutExerciseId);
        if (existing >= 0) {
          const updated = [...old];
          updated[existing] = currentLog; // Replace with latest sets
          return updated;
        }
        return [...old, currentLog];
      });

      const exerciseIndex = prev.upcomingExercises.findIndex(ex => ex.id === exerciseId);
      if (exerciseIndex >= 0) {
        const upcoming = prev.upcomingExercises[exerciseIndex];
        const newCurrent: ExerciseData = {
          ...upcoming,
          sets: Array.from({ length: upcoming.totalSets || 3 }).map((_, i) => ({
            id: i + 1,
            weight: 0,
            reps: 10,
            isCompleted: false
          })),
          completedSets: 0
        };

        setStatus(prevStatus => ({
          ...prevStatus,
          [newCurrent.name]: 'unfinished',
        }));

        return {
          ...prev,
          currentExercise: newCurrent,
          upcomingExercises: prev.upcomingExercises.filter((_, i) => i !== exerciseIndex),
          restTimer: {
            ...prev.restTimer,
            isActive: false
          }
        };
      }
      return prev;
    });
  }, []);

  const handleExerciseRemove = useCallback((exerciseId: string) => {
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        upcomingExercises: prev.upcomingExercises.filter(ex => ex.id !== exerciseId)
      };
    });
    setStatus(prevStatus => {
      const newStatus = { ...prevStatus };
      delete newStatus[exerciseId];
      return newStatus;
    });
  }, []);

  const handleExerciseRename = useCallback((exerciseId: string, newName: string) => {
    setSession(prev => {
      if (!prev) return null;
      if (prev.currentExercise.id === exerciseId) {
        setStatus(prevStatus => {
          const newStatus = { ...prevStatus };
          newStatus[newName] = newStatus[prev.currentExercise.name] || 'unfinished';
          delete newStatus[prev.currentExercise.name];
          return newStatus;
        });
        return {
          ...prev,
          currentExercise: {
            ...prev.currentExercise,
            name: newName
          }
        };
      }
      return {
        ...prev,
        upcomingExercises: prev.upcomingExercises.map(ex =>
          ex.id === exerciseId ? { ...ex, name: newName } : ex
        )
      };
    });
  }, []);

  useEffect(() => {
    if (!session) return;
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        currentTime: formatTime(workoutSeconds),
        restTimer: {
          ...prev.restTimer,
          currentTime: formatTime(restSeconds)
        }
      };
    });
  }, [workoutSeconds, restSeconds]);

  useEffect(() => {
    const interval = setInterval(() => {
      setWorkoutSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!session?.restTimer.isActive || restSeconds <= 0) return;
    const interval = setInterval(() => {
      setRestSeconds(prev => {
        if (prev <= 1) {
          setSession(current => {
            if (!current) return null;
            return {
              ...current,
              restTimer: {
                ...current.restTimer,
                isActive: false
              }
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
      <View className="flex-1 bg-gray-900 justify-center items-center">
        <StatusBar style="light" />
        <ActivityIndicator color="#0070F0" size="large" />
        <Text className="text-white mt-4">Loading session...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View className="flex-1 bg-gray-900 justify-center items-center px-6">
        <StatusBar style="light" />
        <Text className="text-white text-xl font-bold mb-2">No Active Session</Text>
        <Text className="text-gray-400 text-center mb-6">You don't have an active workout session at the moment. Generate or choose a plan to start!</Text>

        <View className="bg-white/5 p-4 rounded-2xl mb-8 w-full border border-white/10">
          <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-2 tracking-widest">Diagnostic Info</Text>
          <Text className="text-zinc-400 text-xs">User: {user?.email || 'Guest'}</Text>
          <Text className="text-zinc-400 text-xs mt-1">Ping (/yo): {diag.ping}</Text>
          <Text className="text-zinc-400 text-xs mt-1">Route Test (/test): {diag.routeTest}</Text>
          <Text className="text-zinc-400 text-xs mt-1">Local DB: {diag.local}</Text>
          <Text className="text-zinc-400 text-xs mt-1">Sync: {diag.sync}</Text>
          <Text className="text-zinc-400 text-xs mt-1">API Fallback: {diag.api}</Text>
          {diag.error && <Text className="text-red-400 text-xs mt-2">Error: {diag.error}</Text>}
        </View>

        <TouchableOpacity
          onPress={loadData}
          className="bg-emerald-500 w-full py-4 rounded-2xl mb-3 shadow-lg shadow-emerald-500/20"
        >
          <Text className="text-black font-bold text-center">Sync & Refresh</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.replace('/')}
          className="bg-zinc-800 w-full py-4 rounded-2xl"
        >
          <Text className="text-white font-bold text-center">Go to Dashboard</Text>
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
