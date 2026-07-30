import { Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

export function InfoBanner({
  title,
  message,
  tone = 'info',
}: {
  title: string;
  message: string;
  tone?: 'info' | 'warning' | 'danger';
}) {
  const danger = tone === 'danger';
  return (
    <View
      accessibilityRole={danger ? 'alert' : 'summary'}
      accessibilityLiveRegion={danger ? 'assertive' : 'none'}
      style={{
        borderRadius: radii.medium,
        borderCurve: 'continuous',
        backgroundColor: danger ? colors.destructiveSoft : colors.accentSoft,
        borderLeftWidth: 5,
        borderLeftColor:
          tone === 'danger'
            ? colors.destructive
            : tone === 'warning'
              ? colors.warning
              : colors.accent,
        padding: spacing.medium,
        gap: spacing.xsmall,
      }}
    >
      <Text
        selectable
        style={{
          color: danger ? colors.destructiveText : colors.text,
          fontSize: 17,
          lineHeight: 22,
          fontWeight: '700',
        }}
      >
        {title}
      </Text>
      <Text
        selectable
        style={{
          color: danger ? colors.destructiveText : colors.text,
          fontSize: 16,
          lineHeight: 23,
        }}
      >
        {message}
      </Text>
    </View>
  );
}
