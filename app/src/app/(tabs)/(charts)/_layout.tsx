import { Stack } from 'expo-router';

import { AppLogoMark } from '@/components/app-logo-mark';

export default function ChartsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Charts',
          headerLargeTitle: true,
          headerLeft: () => <AppLogoMark />,
        }}
      />
    </Stack>
  );
}
