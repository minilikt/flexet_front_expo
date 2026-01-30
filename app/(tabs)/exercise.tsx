import React, { useState, useEffect, useCallback } from 'react';
import { View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { formatTime } from '@/lib/utils';
import { WorkoutSession } from '@/types';
import ExerciseScreen from '@/components/excercise/ExerciseScreen';
import { useAuth } from '@/context/auth';
import api from '@/lib/api';

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

const initialSession: WorkoutSession = {
  id: '1',
  title: 'Day 1-Muscle building',
  currentTime: '01:20',
  currentExercise: {
    id: 'arm-pulldown',
    name: 'Arm Pulldown',
    image: 'https://api.builder.io/api/v1/image/assets/TEMP/9b56fbbf630de01e3ea216c45355184a5e633abd?width=485',
    totalSets: 4,
    completedSets: 1,
    sets: [
      { id: 1, weight: 23, reps: 8, isCompleted: false },
      { id: 2, weight: 23, reps: 8, isCompleted: false },
      { id: 3, weight: 23, reps: 8, isCompleted: false },
      { id: 4, weight: 23, reps: 8, isCompleted: false },
    ]
  },
  upcomingExercises: [
    {
      id: 'lat-pulldown',
      name: 'Lat Pulldown',
      image: 'https://api.builder.io/api/v1/image/assets/TEMP/85d404d0fa9377367c542e57d2c44dec36a290b0?width=120',
      totalSets: 4,
      completedSets: 0,
    },
    {
      id: 'incline-chest-press',
      name: 'Incline Chest Press',
      image: 'https://api.builder.io/api/v1/image/assets/TEMP/7ed465bbbcb688d295cfee4fd61925111ba9dfb6?width=120',
      totalSets: 4,
      completedSets: 0,
    },
    {
      id: 'chest-press',
      name: 'Chest Press',
      image: 'https://api.builder.io/api/v1/image/assets/TEMP/f7dae62d3750b78caa9a8f451e3e66d62d84d335?width=120',
      totalSets: 4,
      completedSets: 0,
    },
    {
      id: 'dumbbell-press',
      name: 'Dumbbell Press',
      image: 'https://api.builder.io/api/v1/image/assets/TEMP/b9142c345af23d070e304df1ff25ab8c46e9690d?width=120',
      totalSets: 4,
      completedSets: 0,
    },
  ],
  restTimer: {
    currentTime: '02:05',
    isActive: true,
  }
};

export default function ExercisePage() {
  const { user } = useAuth();
  const [workoutSeconds, setWorkoutSeconds] = useState(80);
  const [restSeconds, setRestSeconds] = useState(125);
  const [session, setSession] = useState<WorkoutSession>(initialSession);
  const [status, setStatus] = useState<Record<string, 'finished' | 'unfinished'>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // If no user, redirect or handle appropriately
    if (!user) {
      // router.replace('/(auth)/signin'); // Optional: handle pure protection
      setLoading(false); // Set loading to false even without user
      return;
    }

    // Simulate loading user data or status
    // In future, fetch usage: const { data } = await api.get('/workout/session');

    // Default status logic
    const defaultStatus: Record<string, 'finished' | 'unfinished'> = {};
    [session.currentExercise, ...session.upcomingExercises].forEach(w => { defaultStatus[w.name] = 'unfinished'; });
    setStatus(defaultStatus);
    setLoading(false);
  }, [user]);

  const handleBack = useCallback(() => {
    console.log('Back pressed');
    router.back();
  }, []);

  const handleFinish = useCallback(async () => {
    if (!user) return;
    setSaving(true);
    try {
      // Construct payload matching backend expectations if possible
      // For now, sending a generic log submission structure
      const payload = {
        durationMinutes: Math.floor(workoutSeconds / 60),
        notes: "Workout completed via mobile app",
        exercises: [] // Populate with actual completed exercise data logic later
      };

      // Example call: await api.post('/logs/submit', payload);
      // Since backend might need specfic IDs, we'll confirm successful save via console for now
      // or actually try to hit the endpoint if confident.
      // Assuming /logs/submit exists as per frontend.md

      console.log('Saving workout to Node backend...', payload);
      // await api.post('/logs/submit', payload); // Uncomment when IDs match backend db

      // For now, just succeed
      await new Promise(r => setTimeout(r, 1000));

      router.replace('/');
    } catch (error) {
      console.error('Failed to save workout', error);
    } finally {
      setSaving(false);
    }
  }, [user, workoutSeconds]);

  const handleSetComplete = useCallback((setId: number) => {
    setSession(prev => {
      const updatedSets = prev.currentExercise.sets.map(set =>
        set.id === setId ? { ...set, isCompleted: !set.isCompleted } : set
      );
      const completedSets: number = updatedSets.filter((set) => set.isCompleted).length;
      const shouldActivateRest = setId === updatedSets.find(set => !set.isCompleted)?.id;
      // If all sets completed, mark exercise as finished
      if (completedSets === updatedSets.length) {
        setStatus(prevStatus => ({
          ...prevStatus,
          [prev.currentExercise.name]: 'finished',
        }));
      } else {
        setStatus(prevStatus => ({
          ...prevStatus,
          [prev.currentExercise.name]: 'unfinished',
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
  }, []);

  const handleAddSet = useCallback(() => {
    setSession(prev => {
      const newSetId = Math.max(...prev.currentExercise.sets.map(s => s.id)) + 1;
      return {
        ...prev,
        currentExercise: {
          ...prev.currentExercise,
          sets: [
            ...prev.currentExercise.sets,
            { id: newSetId, weight: 23, reps: 8, isCompleted: false }
          ],
          totalSets: prev.currentExercise.totalSets + 1
        }
      };
    });
  }, []);

  const handleTimerAdjust = useCallback((adjustment: number) => {
    setRestSeconds(prev => Math.max(0, prev + adjustment));
  }, []);

  const handleSkipRest = useCallback(() => {
    setRestSeconds(0);
    setSession(prev => ({
      ...prev,
      restTimer: {
        ...prev.restTimer,
        isActive: false
      }
    }));
  }, []);

  const handleExerciseSelect = useCallback((exerciseId: string) => {
    setSession(prev => {
      const exerciseIndex = prev.upcomingExercises.findIndex(ex => ex.id === exerciseId);
      if (exerciseIndex >= 0) {
        const newCurrent = {
          ...prev.upcomingExercises[exerciseIndex],
          sets: Array(prev.upcomingExercises[exerciseIndex].totalSets)
            .fill(0)
            .map((_, i) => ({
              id: i + 1,
              weight: 23,
              reps: 8,
              isCompleted: false
            })),
          completedSets: 0
        };
        // Update status for new current exercise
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
    setSession(prev => ({
      ...prev,
      upcomingExercises: prev.upcomingExercises.filter(ex => ex.id !== exerciseId)
    }));
    setStatus(prevStatus => {
      const newStatus = { ...prevStatus };
      // Remove status for deleted exercise
      Object.keys(newStatus).forEach(name => {
        if (name === exerciseId) delete newStatus[name];
      });
      return newStatus;
    });
  }, []);

  const handleExerciseRename = useCallback((exerciseId: string, newName: string) => {
    setSession(prev => {
      if (prev.currentExercise.id === exerciseId) {
        // Update status key for current exercise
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
    setSession(prev => ({
      ...prev,
      currentTime: formatTime(workoutSeconds),
      restTimer: {
        ...prev.restTimer,
        currentTime: formatTime(restSeconds)
      }
    }));
  }, [workoutSeconds, restSeconds]);

  useEffect(() => {
    const interval = setInterval(() => {
      setWorkoutSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!session.restTimer.isActive || restSeconds <= 0) return;
    const interval = setInterval(() => {
      setRestSeconds(prev => {
        if (prev <= 1) {
          setSession(current => ({
            ...current,
            restTimer: {
              ...current.restTimer,
              isActive: false
            }
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [session.restTimer.isActive, restSeconds]);

  if (loading) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><StatusBar style="light" /><Text>Loading...</Text></View>;
  }

  return (
    <View className="flex-1 bg-gray-900">
      <StatusBar style="light" />
      <ExerciseScreen
        session={session}
        onBack={handleBack}
        onFinish={handleFinish}
        onSetComplete={handleSetComplete}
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