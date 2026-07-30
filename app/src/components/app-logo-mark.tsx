import { Image } from 'expo-image';
import { useColorScheme } from 'react-native';

export function AppLogoMark() {
  const dark = useColorScheme() === 'dark';

  return (
    <Image
      accessible
      accessibilityRole="image"
      accessibilityLabel="Diabetes Tracker logo"
      source="sf:drop.fill"
      style={{ width: 32, height: 32 }}
      contentFit="contain"
      tintColor={dark ? '#5E9EFF' : '#0057B8'}
    />
  );
}
