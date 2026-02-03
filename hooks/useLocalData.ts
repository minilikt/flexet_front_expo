import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { syncService } from '@/services/syncService';
import { useEffect, useState, useCallback } from 'react';

export function useLocalData() {
    const db = useSQLiteContext();

    const getProfile = useCallback(async () => {
        return localDbService.getUserProfile(db);
    }, [db]);

    const getPlans = useCallback(async () => {
        return localDbService.getWorkoutPlans(db);
    }, [db]);

    const getActiveSession = useCallback(async () => {
        return localDbService.getActiveSession(db);
    }, [db]);

    const getAnalytics = useCallback(async (key: string) => {
        return localDbService.getAnalytics(db, key);
    }, [db]);

    const sync = useCallback(async () => {
        return syncService.syncAll(db);
    }, [db]);

    const getActivePlan = useCallback(async () => {
        return localDbService.getActiveWorkoutPlan(db);
    }, [db]);

    const searchExercises = useCallback(async (query: string) => {
        return localDbService.searchExercisesLocally(db, query);
    }, [db]);

    return {
        getProfile,
        getPlans,
        getActivePlan,
        getActiveSession,
        getAnalytics,
        searchExercises,
        sync,
    };
}
