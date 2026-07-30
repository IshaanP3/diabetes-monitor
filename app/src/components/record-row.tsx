import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { formatDateTime, formatRecordValue, recordTypeLabels } from '@/domain/format';
import type { HealthRecord } from '@/domain/models';
import { colors, radii, spacing } from '@/theme/tokens';

export function RecordRow({ record }: { record: HealthRecord }) {
  return (
    <Link href={{ pathname: '/record/[id]', params: { id: record.id } }} asChild>
      <Pressable
        accessibilityLabel={`${recordTypeLabels[record.type]}, ${formatRecordValue(record)}, ${formatDateTime(record.eventAt)}${record.evidencePhotoUri ? ', evidence photo attached' : ''}`}
        accessibilityHint="Opens record details"
        style={({ pressed }) => ({
          minHeight: 76,
          backgroundColor: colors.surface,
          borderRadius: radii.medium,
          borderCurve: 'continuous',
          padding: spacing.medium,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.small,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text selectable style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
            {recordTypeLabels[record.type]}
          </Text>
          <Text
            selectable
            style={{ color: colors.text, fontSize: 17, fontVariant: ['tabular-nums'] }}
          >
            {formatRecordValue(record)}
          </Text>
          <Text selectable style={{ color: colors.secondaryText, fontSize: 15 }}>
            {formatDateTime(record.eventAt)}
          </Text>
          {record.evidencePhotoUri ? (
            <Text selectable style={{ color: colors.accent, fontSize: 15, fontWeight: '600' }}>
              Evidence photo attached
            </Text>
          ) : null}
        </View>
        <Text accessibilityElementsHidden style={{ color: colors.secondaryText, fontSize: 28 }}>
          ›
        </Text>
      </Pressable>
    </Link>
  );
}
