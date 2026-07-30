import { Stack } from 'expo-router';

import { AppLogoMark } from '@/components/app-logo-mark';

export default function LogLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Log',
          headerLargeTitle: true,
          headerLeft: () => <AppLogoMark />,
        }}
      />
      <Stack.Screen name="export" options={{ title: 'Export records' }} />
    </Stack>
  );
}
