import { Pressable, Text, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

export function ChoiceRow<T extends string>({
  label,
  values,
  selected,
  onChange,
}: {
  label: string;
  values: readonly T[];
  selected?: T;
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: spacing.small }}>
      <Text
        selectable
        style={{ color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '600' }}
      >
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.small }}>
        {values.map((value) => {
          const active = value === selected;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => onChange(value)}
              style={({ pressed }) => ({
                minHeight: 48,
                justifyContent: 'center',
                paddingHorizontal: 14,
                borderRadius: radii.medium,
                borderCurve: 'continuous',
                borderWidth: 2,
                borderColor: active ? colors.accent : colors.border,
                backgroundColor: active ? colors.accentSoft : colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text
                selectable
                style={{ color: colors.text, fontSize: 17, fontWeight: active ? '700' : '500' }}
              >
                {value}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
