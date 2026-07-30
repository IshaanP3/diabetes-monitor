import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

import { migrateDatabase } from '@/database/migrations';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="diabetes-tracker.db" onInit={migrateDatabase}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="record/[id]" options={{ title: 'Record details' }} />
          <Stack.Screen
            name="settings/index"
            options={{ title: 'Settings', presentation: 'modal' }}
          />
          <Stack.Screen
            name="privacy"
            options={{ title: 'Privacy and safety', presentation: 'modal' }}
          />
        </Stack>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
