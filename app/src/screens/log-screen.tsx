import { Link, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { Card, SectionTitle } from '@/components/card';
import { ChoiceRow } from '@/components/choice-row';
import { InfoBanner } from '@/components/info-banner';
import { RecordRow } from '@/components/record-row';
import { formatDate } from '@/domain/format';
import type { HealthRecord, RecordType } from '@/domain/models';
import { useRecords } from '@/hooks/use-records';
import { colors, spacing } from '@/theme/tokens';

type Filter = 'All' | 'Glucose' | 'Insulin' | 'Weight' | 'Meals';
const filters: readonly Filter[] = ['All', 'Glucose', 'Insulin', 'Weight', 'Meals'];
const filterTypes: Record<Exclude<Filter, 'All'>, RecordType> = {
  Glucose: 'glucose',
  Insulin: 'insulin',
  Weight: 'weight',
  Meals: 'meal',
};
export function LogScreen() {
  const { records, loading, error } = useRecords();
  const [filter, setFilter] = useState<Filter>('All');
  const sections = useMemo(() => {
    const visible =
      filter === 'All' ? records : records.filter((record) => record.type === filterTypes[filter]);
    const groups = new Map<string, HealthRecord[]>();
    visible.forEach((record) => {
      const date = formatDate(record.eventAt);
      groups.set(date, [...(groups.get(date) ?? []), record]);
    });
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [filter, records]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/(tabs)/(log)/export" asChild>
              <Pressable
                accessibilityRole="button"
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.accent, fontSize: 17, fontWeight: '600' }}>
                  Export
                </Text>
              </Pressable>
            </Link>
          ),
        }}
      />
      <SectionList
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{
          padding: spacing.medium,
          paddingBottom: spacing.xlarge,
          gap: spacing.small,
        }}
        sections={sections}
        keyExtractor={(record) => record.id}
        renderItem={({ item }) => <RecordRow record={item} />}
        renderSectionHeader={({ section }) => (
          <Text
            selectable
            style={{
              color: colors.text,
              fontSize: 19,
              lineHeight: 25,
              fontWeight: '700',
              backgroundColor: colors.background,
              paddingVertical: spacing.small,
            }}
          >
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          <View style={{ gap: spacing.medium, paddingBottom: spacing.small }}>
            <ChoiceRow
              label="Show records"
              values={filters}
              selected={filter}
              onChange={setFilter}
            />
            {error ? (
              <InfoBanner tone="warning" title="Could not load records" message={error} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <Text selectable style={{ color: colors.secondaryText, fontSize: 17 }}>
              Loading records…
            </Text>
          ) : (
            <Card>
              <SectionTitle>No records to show</SectionTitle>
              <Text
                selectable
                style={{ color: colors.secondaryText, fontSize: 17, lineHeight: 24 }}
              >
                Add a record or choose a different filter.
              </Text>
              <Link href="/(tabs)/(add)" asChild>
                <AccessibleButton label="Add a record" icon="plus.circle.fill" />
              </Link>
            </Card>
          )
        }
        stickySectionHeadersEnabled
      />
    </>
  );
}
