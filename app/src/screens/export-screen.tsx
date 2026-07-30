import DateTimePicker from '@react-native-community/datetimepicker';
import { useMemo, useState } from 'react';
import { Alert, Text } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { ChoiceRow } from '@/components/choice-row';
import { InfoBanner } from '@/components/info-banner';
import type { RecordType } from '@/domain/models';
import { useRecords } from '@/hooks/use-records';
import { shareRecordsCsv, summarizeExport } from '@/services/export';
import { colors } from '@/theme/tokens';

type ExportCategory = 'All' | 'Glucose' | 'Weight' | 'Insulin' | 'Meals';
const categories: readonly ExportCategory[] = ['All', 'Glucose', 'Weight', 'Insulin', 'Meals'];
const categoryType: Record<Exclude<ExportCategory, 'All'>, RecordType> = {
  Glucose: 'glucose',
  Weight: 'weight',
  Insulin: 'insulin',
  Meals: 'meal',
};

export function ExportScreen() {
  const { records } = useRecords();
  const [category, setCategory] = useState<ExportCategory>('All');
  const [anchorNow] = useState(() => Date.now());
  const [start, setStart] = useState(() => new Date(anchorNow - 30 * 86_400_000));
  const [end, setEnd] = useState(() => new Date(anchorNow));
  const [sharing, setSharing] = useState(false);
  const selected = useMemo(
    () =>
      records.filter(
        (record) =>
          record.eventAt >= start.getTime() &&
          record.eventAt <= end.getTime() + 86_400_000 - 1 &&
          (category === 'All' || record.type === categoryType[category]),
      ),
    [category, end, records, start],
  );

  async function share() {
    if (!selected.length) {
      Alert.alert(
        'Nothing to export',
        'Choose a range and category containing at least one record.',
      );
      return;
    }
    setSharing(true);
    try {
      await shareRecordsCsv(selected);
    } catch (caught) {
      Alert.alert(
        'Could not share',
        caught instanceof Error ? caught.message : 'Please try again.',
      );
    } finally {
      setSharing(false);
    }
  }

  return (
    <AppScreen>
      <InfoBanner
        title="You choose when to share"
        message="The CSV stays on this device until you explicitly open the share sheet. Nothing is emailed or uploaded automatically."
      />
      <ChoiceRow
        label="Record category"
        values={categories}
        selected={category}
        onChange={setCategory}
      />
      <Card>
        <SectionTitle>Date range</SectionTitle>
        <Text selectable style={{ color: colors.text, fontSize: 17 }}>
          Start date
        </Text>
        <DateTimePicker
          value={start}
          mode="date"
          maximumDate={end}
          onChange={(_, date) => date && setStart(date)}
        />
        <Text selectable style={{ color: colors.text, fontSize: 17 }}>
          End date
        </Text>
        <DateTimePicker
          value={end}
          mode="date"
          minimumDate={start}
          maximumDate={new Date()}
          onChange={(_, date) => date && setEnd(date)}
        />
      </Card>
      <Card>
        <SectionTitle>Export summary</SectionTitle>
        <BodyText>{summarizeExport(selected)}</BodyText>
        <BodyText>
          CSV includes record types, original units, timestamps, timezone, source, notes, and
          estimate labels.
        </BodyText>
      </Card>
      <AccessibleButton
        label="Open share sheet"
        icon="square.and.arrow.up"
        disabled={sharing || !selected.length}
        onPress={() => void share()}
      />
    </AppScreen>
  );
}
