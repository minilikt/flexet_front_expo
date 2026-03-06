import { localDbService } from '@/services/localDbService';
import api from '@/lib/api';
import { SQLiteDatabase } from 'expo-sqlite';

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  preferredName?: string;
  avatar?: string;
  localAvatar?: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  goal?: string;
  trainingLevel?: string;
  activityLevel?: string;
  workoutDays?: string[];
}


export const profileData = {
  async get(db: SQLiteDatabase, forceSync = false): Promise<UserProfile | null> {
    // 1. Get from local DB first
    let localProfile = await localDbService.getUserProfile(db);
    let profile = localProfile;

    // 2. If no local profile or forceSync, fetch from remote
    if (!profile || forceSync) {
      try {
        const response = await api.get('/users/profile');
        if (response.data?.success) {
          const remoteProfile = response.data.data.user;
          // Merge local with remote to preserve fields backend doesn't track (e.g. workoutDays, preferredName as name if empty)
          profile = {
            ...localProfile,
            ...remoteProfile,
            // Preserve specific frontend-only fields that the backend drops
            workoutDays: localProfile?.workoutDays || remoteProfile.workoutDays,
            bmi: localProfile?.bmi || remoteProfile.bmi,
            name: remoteProfile.name || localProfile?.name,
            activityLevel: remoteProfile.activityLevel || localProfile?.activityLevel,
            avatar: remoteProfile.avatar || localProfile?.avatar,
            goal: remoteProfile.goal || localProfile?.goal,
            trainingLevel: remoteProfile.trainingLevel || localProfile?.trainingLevel,
          };
          // Save to local DB for next time
          await localDbService.saveUserProfile(db, profile);
        }
      } catch (error) {
        console.error('[profileData] Failed to sync remote profile:', error);
      }
    }

    return profile;
  },

  async update(db: SQLiteDatabase, payload: Partial<UserProfile>): Promise<UserProfile> {
    const currentProfile = await localDbService.getUserProfile(db);
    const updatedProfile = {
      ...currentProfile,
      ...payload
    };

    // 1. Save locally with dirty flag
    await localDbService.saveUserProfile(db, updatedProfile, 1);

    // 2. Add to sync queue for background processing if offline
    const queueId = await localDbService.addToSyncQueue(db, payload, 'PROFILE_UPDATE');

    // 3. Attempt immediate sync
    try {
      const { syncService } = require('@/services/syncService'); // Dynamic import to avoid circular dependency if any
      await syncService.syncProfileUpdate(payload);

      // 4. If success, clear dirty flag and remove from queue
      await localDbService.setUserProfileDirty(db, 0);
      await localDbService.removeFromSyncQueue(db, queueId);
      console.log('[profileData] Profile synced immediately');
    } catch (error) {
      console.log('[profileData] Profile update queued for later sync');
    }

    return updatedProfile;
  },

  async saveLocal(db: SQLiteDatabase, profile: UserProfile) {
    await localDbService.saveUserProfile(db, profile);
  }
};
