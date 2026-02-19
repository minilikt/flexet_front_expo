import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { profileData, UserProfile } from '@/lib/data/profile';
import { localDbService } from '@/services/localDbService';

export function useProfile() {
  const db = useSQLiteContext();

  const getProfile = useCallback(
    async (refresh: boolean = false) => {
      return profileData.get(db, refresh);
    },
    [db]
  );

  const updateProfile = useCallback(
    async (payload: Partial<UserProfile>) => {
      return profileData.update(db, payload);
    },
    [db]
  );

  const saveAvatarLocally = useCallback(
    async (user: any, key: string, localUri: string) => {
      const updatedUser = {
        ...user,
        avatar: key,
        localAvatar: localUri,
      };
      return localDbService.saveUserProfile(db, updatedUser);
    },
    [db]
  );

  return {
    getProfile,
    updateProfile,
    saveAvatarLocally,
  };
}
