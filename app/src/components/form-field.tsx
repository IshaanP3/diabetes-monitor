import type { ComponentProps } from 'react';
import { Text, TextInput, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

interface FormFieldProps extends ComponentProps<typeof TextInput> {
  label: string;
  error?: string;
  help?: string;
}

export function FormField({ label, error, help, style, ...props }: FormFieldProps) {
  return (
    <View style={{ gap: spacing.xsmall }}>
      <Text
        selectable
        style={{ color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '600' }}
      >
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        allowFontScaling
        placeholderTextColor={colors.secondaryText}
        style={[
          {
            minHeight: 54,
            borderWidth: 2,
            borderColor: error ? colors.destructive : colors.border,
            backgroundColor: colors.surface,
            borderRadius: radii.medium,
            borderCurve: 'continuous',
            color: colors.text,
            fontSize: 20,
            paddingHorizontal: spacing.medium,
            paddingVertical: 12,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text
          selectable
          accessibilityRole="alert"
          style={{ color: colors.destructive, fontSize: 16, lineHeight: 21 }}
        >
          {error}
        </Text>
      ) : help ? (
        <Text selectable style={{ color: colors.secondaryText, fontSize: 15, lineHeight: 20 }}>
          {help}
        </Text>
      ) : null}
    </View>
  );
}
