import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '@/lib/storage';
import api from '@/lib/api';
import { router } from 'expo-router';

interface User {
    id: string;
    userId: string;
    email: string;
    name?: string;
    avatar?: string;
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

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        try {
            const token = await storage.getItem('accessToken');
            if (token) {
                const response = await api.get('/auth/me');
                // The backend now returns { success: true, data: user } via sendResponse
                setUser(response.data.data);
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
        router.replace('/(tabs)');
    }

    async function signUp(email: string, password: string) {
        const response = await api.post('/auth/register', { email, password });
        const { accessToken, refreshToken, user: userData } = response.data.data;
        await storage.setItem('accessToken', accessToken);
        await storage.setItem('refreshToken', refreshToken);

        setUser(userData);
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
