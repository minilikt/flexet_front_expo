import { localDbService } from '@/services/localDbService';
import api from '@/lib/api';
import { SQLiteDatabase } from 'expo-sqlite';

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  localAvatar?: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  goal?: string;
  trainingLevel?: string;
  activityLevel?: string;
  workoutDays?: string[];
}

export const profileData = {
  async get(db: SQLiteDatabase, forceSync = false): Promise<UserProfile | null> {
    // 1. Get from local DB first
    let profile = await localDbService.getUserProfile(db);

    // 2. If no local profile or forceSync, fetch from remote
    if (!profile || forceSync) {
      try {
        const response = await api.get('/users/profile');
        if (response.data?.success) {
          profile = response.data.data.user;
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
    const response = await api.put('/users/profile', payload);
    const updatedProfile = response.data.data.user;
    
    // Always sync updated profile to local DB
    await localDbService.saveUserProfile(db, updatedProfile);
    
    return updatedProfile;
  },

  async saveLocal(db: SQLiteDatabase, profile: UserProfile) {
    await localDbService.saveUserProfile(db, profile);
  }
};
