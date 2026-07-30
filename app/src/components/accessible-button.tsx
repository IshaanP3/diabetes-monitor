import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

interface AccessibleButtonProps extends Omit<
  ComponentProps<typeof Pressable>,
  'children' | 'style'
> {
  label: string;
  hint?: string;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'destructive';
  style?: StyleProp<ViewStyle>;
}

export function AccessibleButton({
  label,
  hint,
  icon,
  variant = 'primary',
  disabled,
  onPress,
  style,
  ...props
}: AccessibleButtonProps) {
  const primary = variant === 'primary';
  const destructive = variant === 'destructive';
  const foreground = primary ? '#FFFFFF' : destructive ? '#D70015' : '#0057B8';
  const background = primary ? colors.accent : colors.surface;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      disabled={disabled}
      onPress={(event) => {
        if (process.env.EXPO_OS === 'ios') void Haptics.selectionAsync();
        onPress?.(event);
      }}
      style={({ pressed }) => [
        {
          minHeight: 54,
          borderRadius: radii.medium,
          borderCurve: 'continuous',
          backgroundColor: background,
          borderWidth: primary ? 0 : 1,
          borderColor: destructive ? colors.destructive : colors.border,
          paddingHorizontal: spacing.medium,
          paddingVertical: 12,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
          justifyContent: 'center',
        },
        style,
      ]}
      {...props}
    >
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.small,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon ? (
          <Image source={`sf:${icon}`} style={{ width: 24, height: 24 }} tintColor={foreground} />
        ) : null}
        <Text
          selectable
          maxFontSizeMultiplier={2}
          style={{
            color: foreground,
            fontSize: 18,
            lineHeight: 23,
            fontWeight: '700',
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
