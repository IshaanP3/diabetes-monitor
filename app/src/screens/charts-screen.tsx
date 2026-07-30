import DateTimePicker from '@react-native-community/datetimepicker';
import SegmentedControl from '@react-native-segmented-control/segmented-control';
import { Link, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { ChoiceRow } from '@/components/choice-row';
import { InfoBanner } from '@/components/info-banner';
import { MeasurementChart } from '@/components/measurement-chart';
import { RecordRow } from '@/components/record-row';
import { getPreferences } from '@/database/preferences';
import { CHART_PERIODS, getChartRange, type ChartPeriod } from '@/domain/chart-period';
import { formatDateTime } from '@/domain/format';
import { getLatestGlucoseWarning } from '@/domain/glucose-warning';
import type { HealthRecord } from '@/domain/models';
import { calculateTrend } from '@/domain/trend';
import { convertGlucose, convertWeight, roundForUnit } from '@/domain/units';
import { useRecords } from '@/hooks/use-records';
import { colors, spacing } from '@/theme/tokens';

type Metric = 'Glucose' | 'Weight' | 'Insulin' | 'Carbohydrates' | 'Sugar';

const metricValues: readonly Metric[] = ['Glucose', 'Weight', 'Insulin', 'Carbohydrates', 'Sugar'];

function metricValue(
  record: HealthRecord,
  metric: Metric,
  glucoseUnit: 'mg/dL' | 'mmol/L',
  weightUnit: 'kg' | 'lb',
) {
  if (metric === 'Glucose' && record.type === 'glucose') {
    return roundForUnit(convertGlucose(record.value, record.unit, glucoseUnit), glucoseUnit);
  }
  if (metric === 'Weight' && record.type === 'weight') {
    return roundForUnit(convertWeight(record.value, record.unit, weightUnit), weightUnit);
  }
  if (metric === 'Insulin' && record.type === 'insulin') return record.doseUnits;
  if (metric === 'Carbohydrates' && record.type === 'meal')
    return record.nutrition.carbohydratesGrams;
  if (metric === 'Sugar' && record.type === 'meal') return record.nutrition.sugarGrams;
  return null;
}

export function ChartsScreen() {
  const db = useSQLiteContext();
  const { records, loading, error, refreshedAt } = useRecords();
  const [metric, setMetric] = useState<Metric>('Glucose');
  const [period, setPeriod] = useState<ChartPeriod>('All time');
  const [rangeAnchor, setRangeAnchor] = useState(() => Date.now());
  const [mode, setMode] = useState(0);
  const [customStart, setCustomStart] = useState(() => new Date(Date.now() - 7 * 86_400_000));
  const [customEnd, setCustomEnd] = useState(() => new Date());
  const [glucoseUnit, setGlucoseUnit] = useState<'mg/dL' | 'mmol/L'>('mg/dL');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  useEffect(() => {
    void getPreferences(db).then((preferences) => {
      setGlucoseUnit(preferences.glucoseUnit);
      setWeightUnit(preferences.weightUnit);
    });
  }, [db]);

  const range = getChartRange(
    period,
    Math.max(rangeAnchor, refreshedAt),
    customStart.getTime(),
    customEnd.getTime(),
  );

  function changePeriod(nextPeriod: ChartPeriod) {
    setPeriod(nextPeriod);
    setRangeAnchor(Date.now());
  }

  const selected = useMemo(
    () =>
      records
        .filter((record) => record.eventAt >= range.startAt && record.eventAt <= range.endAt)
        .map((record) => ({
          record,
          value: metricValue(record, metric, glucoseUnit, weightUnit),
        }))
        .filter((item): item is { record: HealthRecord; value: number } => item.value != null)
        .sort((a, b) => a.record.eventAt - b.record.eventAt),
    [glucoseUnit, metric, range.endAt, range.startAt, records, weightUnit],
  );

  const trend = calculateTrend(
    selected.map((item) => ({ timestamp: item.record.eventAt, value: item.value })),
  );
  const unit =
    metric === 'Glucose'
      ? glucoseUnit
      : metric === 'Weight'
        ? weightUnit
        : metric === 'Insulin'
          ? 'units'
          : 'g estimate';
  const nearbyEvents = records
    .filter(
      (record) =>
        (record.type === 'insulin' || record.type === 'meal') &&
        record.eventAt >= range.startAt &&
        record.eventAt <= range.endAt,
    )
    .slice(0, 8);
  const latestInsulin = records.find((record) => record.type === 'insulin');
  const glucoseWarning = getLatestGlucoseWarning(records);

  return (
    <AppScreen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/settings" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open settings"
                style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.accent, fontSize: 17, fontWeight: '600' }}>
                  Settings
                </Text>
              </Pressable>
            </Link>
          ),
        }}
      />
      {glucoseWarning ? (
        <InfoBanner tone="danger" title={glucoseWarning.title} message={glucoseWarning.message} />
      ) : null}
      <InfoBanner
        title="Mathematical summary only"
        message="Trends describe the selected records. They are not medical advice and do not predict what will happen next."
      />
      <ChoiceRow label="Measurement" values={metricValues} selected={metric} onChange={setMetric} />
      <ChoiceRow
        label="Time period"
        values={CHART_PERIODS}
        selected={period}
        onChange={changePeriod}
      />
      {period === 'Custom' ? (
        <Card>
          <SectionTitle>Custom date range</SectionTitle>
          <Text selectable style={{ color: colors.text, fontSize: 17 }}>
            Start date
          </Text>
          <DateTimePicker
            value={customStart}
            mode="date"
            maximumDate={customEnd}
            onChange={(_, date) => date && setCustomStart(date)}
          />
          <Text selectable style={{ color: colors.text, fontSize: 17 }}>
            End date
          </Text>
          <DateTimePicker
            value={customEnd}
            mode="date"
            minimumDate={customStart}
            maximumDate={new Date()}
            onChange={(_, date) => date && setCustomEnd(date)}
          />
        </Card>
      ) : null}
      <SegmentedControl
        accessibilityLabel="Chart or list view"
        values={['Chart', 'List']}
        selectedIndex={mode}
        onChange={({ nativeEvent }) => setMode(nativeEvent.selectedSegmentIndex)}
      />

      {loading ? <BodyText>Loading records…</BodyText> : null}
      {error ? <InfoBanner tone="warning" title="Could not load records" message={error} /> : null}
      {!loading && !selected.length ? (
        <Card>
          <SectionTitle>No {metric.toLowerCase()} records in this period</SectionTitle>
          <BodyText>
            Add the first record
            {period === 'All time' ? '.' : ' or choose a longer period.'}
          </BodyText>
          <Link href="/(tabs)/(add)" asChild>
            <AccessibleButton label="Add a record" icon="plus.circle.fill" />
          </Link>
        </Card>
      ) : null}

      {selected.length ? (
        <Card>
          <SectionTitle>{metric}</SectionTitle>
          {mode === 0 ? (
            <MeasurementChart
              label={metric}
              unit={unit}
              points={selected.map((item) => ({
                timestamp: item.record.eventAt,
                value: item.value,
              }))}
            />
          ) : (
            <View style={{ gap: spacing.small }}>
              {selected.map(({ record }) => (
                <RecordRow key={record.id} record={record} />
              ))}
            </View>
          )}
        </Card>
      ) : null}

      <Card accessibilityLabel={`${trend.description} ${trend.readingCount} readings used.`}>
        <SectionTitle>Trend summary</SectionTitle>
        <Text
          selectable
          style={{ color: colors.text, fontSize: 19, lineHeight: 27, fontWeight: '600' }}
        >
          {trend.description}
        </Text>
        <BodyText>
          {trend.readingCount} readings used. This is a mathematical summary, not medical advice.
        </BodyText>
      </Card>

      {metric === 'Glucose' && nearbyEvents.length ? (
        <Card>
          <SectionTitle>Insulin and meal events</SectionTitle>
          <BodyText>
            These events share the timeline. The app does not imply that one event caused another.
          </BodyText>
          {nearbyEvents.map((record) => (
            <Text
              key={record.id}
              selectable
              style={{ color: colors.text, fontSize: 16, lineHeight: 23 }}
            >
              {record.type === 'insulin'
                ? `${record.insulinName} · ${record.doseUnits} units`
                : record.type === 'meal'
                  ? `${record.title} · estimated meal data`
                  : 'Event'}{' '}
              — {formatDateTime(record.eventAt)}
            </Text>
          ))}
        </Card>
      ) : null}

      {latestInsulin?.type === 'insulin' ? (
        <Card>
          <SectionTitle>Most recently recorded insulin</SectionTitle>
          <Text
            selectable
            style={{ color: colors.text, fontSize: 18, fontVariant: ['tabular-nums'] }}
          >
            {latestInsulin.insulinName} · {latestInsulin.doseUnits} units
          </Text>
          <BodyText>{formatDateTime(latestInsulin.eventAt)}. No next dose is suggested.</BodyText>
        </Card>
      ) : null}
    </AppScreen>
  );
}
