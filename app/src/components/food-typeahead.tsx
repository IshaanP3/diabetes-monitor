import { Pressable, Text, View } from 'react-native';

import { FormField } from '@/components/form-field';
import type { FoodCatalogItem } from '@/services/food-catalog';
import { searchFoodCatalog } from '@/services/food-catalog';
import { colors, radii, spacing } from '@/theme/tokens';

export function FoodTypeahead({
  value,
  selectedFood,
  error,
  onChangeText,
  onSelect,
}: {
  value: string;
  selectedFood?: FoodCatalogItem;
  error?: string;
  onChangeText: (value: string) => void;
  onSelect: (food: FoodCatalogItem) => void;
}) {
  const matches = value.trim() && selectedFood?.name !== value ? searchFoodCatalog(value, 8) : [];

  return (
    <View style={{ gap: spacing.small }}>
      <FormField
        label="Food type"
        value={value}
        onChangeText={onChangeText}
        error={error}
        autoCapitalize="words"
        autoCorrect={false}
        help={
          selectedFood
            ? 'Selected from the USDA food catalog.'
            : 'Start typing, then choose the closest food from the shortened list.'
        }
      />
      {matches.length ? (
        <View
          accessibilityRole="list"
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.medium,
            borderCurve: 'continuous',
            overflow: 'hidden',
            backgroundColor: colors.surface,
          }}
        >
          {matches.map((food, index) => (
            <Pressable
              key={food.id}
              accessibilityRole="button"
              accessibilityLabel={`Choose ${food.name}`}
              onPress={() => onSelect(food)}
              style={({ pressed }) => ({
                minHeight: 52,
                justifyContent: 'center',
                paddingHorizontal: spacing.medium,
                paddingVertical: spacing.small,
                borderTopWidth: index ? 1 : 0,
                borderTopColor: colors.border,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Text style={{ color: colors.text, fontSize: 17, lineHeight: 23 }}>{food.name}</Text>
              <Text
                style={{
                  color: colors.secondaryText,
                  fontSize: 14,
                  lineHeight: 19,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {food.carbohydrate} g carbohydrate · {food.sugar} g sugar per 100 g
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
