import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '@/lib/storage';
import api from '@/lib/api';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';

interface User {
    id: string;
    userId: string;
    email: string;
    name?: string;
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
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const db = useSQLiteContext();

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        try {
            // Try local first
            const localUser = await localDbService.getUserProfile(db);
            if (localUser) {
                setUser(localUser);
                setIsLoading(false);
            }

            const token = await storage.getItem('accessToken');
            if (token) {
                const response = await api.get('/auth/me');
                const userData = response.data.data;
                setUser(userData);

                // Preserve local avatar if it exists in current state or local DB
                if (localUser?.localAvatar) {
                    userData.localAvatar = localUser.localAvatar;
                }

                setUser({ ...userData });
                await localDbService.saveUserProfile(db, userData);
            }
        } catch (error) {
            console.error('Auth check failed', error);
        } finally {
            setIsLoading(false);
        }
    }

    async function signIn(email: string, password: string) {
        const response = await api.post('/auth/login', { email, password });
        const { accessToken, refreshToken, user: userData } = response.data.data;
        await storage.setItem('accessToken', accessToken);
        await storage.setItem('refreshToken', refreshToken);

        setUser(userData);
        await localDbService.saveUserProfile(db, userData);
        router.replace('/(tabs)');
    }

    async function signUp(email: string, password: string) {
        const response = await api.post('/auth/register', { email, password });
        const { accessToken, refreshToken, user: userData } = response.data.data;
        await storage.setItem('accessToken', accessToken);
        await storage.setItem('refreshToken', refreshToken);

        setUser(userData);
        await localDbService.saveUserProfile(db, userData);
        router.replace('/(auth)/onboarding');
    }

    async function signOut() {
        const token = await storage.getItem('refreshToken');
        if (token) {
            try {
                await api.post('/auth/logout', { token });
            } catch (error) {
                console.error('Logout failed on server', error);
            }
        }
        await storage.deleteItem('accessToken');
        await storage.deleteItem('refreshToken');
        setUser(null);
        router.replace('/(auth)/signin');
    }

    return (
        <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, refreshUser: checkAuth }}>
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
