import { Text, useWindowDimensions, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { formatDateTime } from '@/domain/format';
import { colors, spacing } from '@/theme/tokens';

export interface ChartPoint {
  timestamp: number;
  value: number;
}

export function MeasurementChart({
  points,
  unit,
  label,
}: {
  points: ChartPoint[];
  unit: string;
  label: string;
}) {
  const { width } = useWindowDimensions();
  const ordered = [...points].sort((a, b) => a.timestamp - b.timestamp);
  const description = ordered.length
    ? `${label} chart with ${ordered.length} observations from ${formatDateTime(ordered[0].timestamp)} to ${formatDateTime(ordered.at(-1)!.timestamp)}.`
    : `${label} chart has no observations.`;

  return (
    <View style={{ gap: spacing.small }}>
      <Text
        selectable
        accessibilityRole="summary"
        style={{ color: colors.secondaryText, fontSize: 16, lineHeight: 22 }}
      >
        {description} Values are shown as individual points in {unit}.
      </Text>
      {ordered.length ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <LineChart
            data={ordered.map((point, index) => ({
              value: point.value,
              label:
                index === 0 || index === ordered.length - 1
                  ? new Intl.DateTimeFormat('en-ID', { day: 'numeric', month: 'short' }).format(
                      point.timestamp,
                    )
                  : '',
            }))}
            width={Math.max(width - 96, 220)}
            height={220}
            thickness={0}
            dataPointsColor="#0057B8"
            dataPointsRadius={6}
            color="#0057B8"
            yAxisTextStyle={{ color: colors.secondaryText, fontSize: 13 }}
            xAxisLabelTextStyle={{ color: colors.secondaryText, fontSize: 13 }}
            rulesColor={colors.border}
            noOfSections={4}
            initialSpacing={12}
            endSpacing={12}
            adjustToWidth
            isAnimated={false}
          />
        </View>
      ) : null}
      {ordered.length === 1 ? (
        <Text
          selectable
          style={{
            color: colors.text,
            fontSize: 17,
            lineHeight: 23,
            fontVariant: ['tabular-nums'],
          }}
        >
          First point: {ordered[0].value} {unit}
        </Text>
      ) : null}
    </View>
  );
}
