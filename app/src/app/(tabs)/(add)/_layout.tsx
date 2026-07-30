import { Stack } from 'expo-router';

import { AppLogoMark } from '@/components/app-logo-mark';

export default function AddLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Add',
          headerLargeTitle: true,
          headerLeft: () => <AppLogoMark />,
        }}
      />
      <Stack.Screen name="glucose" options={{ title: 'Blood glucose' }} />
      <Stack.Screen name="weight" options={{ title: 'Weight' }} />
      <Stack.Screen name="insulin" options={{ title: 'Insulin dose' }} />
      <Stack.Screen name="meal" options={{ title: 'Meal or snack' }} />
    </Stack>
  );
}
