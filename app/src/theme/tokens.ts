import { DynamicColorIOS, PlatformColor } from 'react-native';

export const colors = {
  background: PlatformColor('systemGroupedBackground'),
  surface: PlatformColor('secondarySystemGroupedBackground'),
  text: PlatformColor('label'),
  secondaryText: PlatformColor('secondaryLabel'),
  border: PlatformColor('separator'),
  accent: DynamicColorIOS({ light: '#0057B8', dark: '#5E9EFF' }),
  accentSoft: DynamicColorIOS({ light: '#E7F1FF', dark: '#142A47' }),
  success: DynamicColorIOS({ light: '#176B3A', dark: '#63D68B' }),
  warning: DynamicColorIOS({ light: '#765500', dark: '#FFD76A' }),
  destructive: PlatformColor('systemRed'),
  destructiveSoft: DynamicColorIOS({ light: '#FDE8EA', dark: '#3B171C' }),
  destructiveText: DynamicColorIOS({ light: '#8A0011', dark: '#FF9DA8' }),
  chart: DynamicColorIOS({ light: '#0057B8', dark: '#6FA8FF' }),
};

export const spacing = {
  xsmall: 6,
  small: 10,
  medium: 16,
  large: 24,
  xlarge: 32,
};

export const radii = {
  medium: 14,
  large: 20,
};
