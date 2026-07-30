import type { PropsWithChildren } from 'react';
import { Text, View, type ViewProps } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

export function Card({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radii.large,
          borderCurve: 'continuous',
          padding: spacing.medium,
          gap: spacing.small,
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  return (
    <Text
      selectable
      style={{ color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: '700' }}
    >
      {children}
    </Text>
  );
}

export function BodyText({ children }: PropsWithChildren) {
  return (
    <Text selectable style={{ color: colors.secondaryText, fontSize: 17, lineHeight: 24 }}>
      {children}
    </Text>
  );
}
