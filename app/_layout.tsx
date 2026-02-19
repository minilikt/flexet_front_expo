import 'react-native-gesture-handler';
import React from 'react';
import '@/global.css';

import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { AuthProvider } from '@/context/auth';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

import { SQLiteProvider } from 'expo-sqlite';
import { DATABASE_NAME, migrateDbIfNeeded } from '@/services/localDbService';
import { SyncOverlay } from '@/components/SyncOverlay';

export default function RootLayout() {
  const { colorScheme, setColorScheme } = useColorScheme();

  React.useEffect(() => {
    setColorScheme('dark');
  }, []);

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
      <AuthProvider>
        <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }} />
          <SyncOverlay />
          <PortalHost />
        </ThemeProvider>
      </AuthProvider>
    </SQLiteProvider>
  );
}
