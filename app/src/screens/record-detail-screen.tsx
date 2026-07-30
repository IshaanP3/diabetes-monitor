import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Linking, Text } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { InfoBanner } from '@/components/info-banner';
import { deleteRecord, getRecord } from '@/database/repository';
import { formatDateTime, formatRecordValue, recordTypeLabels } from '@/domain/format';
import type { HealthRecord } from '@/domain/models';
import { deleteRecordPhotos } from '@/services/photos';
import { colors, spacing } from '@/theme/tokens';

export function RecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [record, setRecord] = useState<HealthRecord | null>();

  useFocusEffect(
    useCallback(() => {
      void getRecord(db, id).then(setRecord);
    }, [db, id]),
  );

  if (record === undefined) {
    return (
      <AppScreen>
        <BodyText>Loading record…</BodyText>
      </AppScreen>
    );
  }
  if (record === null) {
    return (
      <AppScreen>
        <InfoBanner
          tone="warning"
          title="Record not found"
          message="This record may already have been deleted."
        />
      </AppScreen>
    );
  }

  function edit() {
    const pathname =
      record!.type === 'meal'
        ? '/(tabs)/(add)/meal'
        : record!.type === 'glucose'
          ? '/(tabs)/(add)/glucose'
          : record!.type === 'weight'
            ? '/(tabs)/(add)/weight'
            : '/(tabs)/(add)/insulin';
    router.push({ pathname, params: { id: record!.id } });
  }

  function confirmDelete() {
    Alert.alert(
      'Delete this record?',
      'This permanently removes the record and its linked evidence photos from this device. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete record',
          style: 'destructive',
          onPress: async () => {
            const deleted = await deleteRecord(db, record!.id);
            if (deleted) await deleteRecordPhotos(deleted);
            router.back();
          },
        },
      ],
    );
  }

  return (
    <AppScreen>
      {record.type === 'meal' ? (
        <InfoBanner
          tone="warning"
          title="Estimated information"
          message="Meal carbohydrates and sugar are estimates based on the selected USDA food type and entered weight."
        />
      ) : (
        <InfoBanner
          title="User-entered information"
          message="This record is shown without medical interpretation."
        />
      )}
      <Card>
        <SectionTitle>{recordTypeLabels[record.type]}</SectionTitle>
        <Text
          selectable
          style={{
            color: colors.text,
            fontSize: 25,
            lineHeight: 32,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
          }}
        >
          {formatRecordValue(record)}
        </Text>
        <BodyText>{formatDateTime(record.eventAt)}</BodyText>
        <BodyText>
          Original timezone: {record.timezone} (UTC offset {record.timezoneOffsetMinutes} minutes)
        </BodyText>
        <BodyText>Source: {record.source.replace('-', ' ')}</BodyText>
      </Card>
      {record.type === 'glucose' && record.context ? (
        <Card>
          <SectionTitle>Timing</SectionTitle>
          <BodyText>{record.context}</BodyText>
        </Card>
      ) : null}
      {[record.evidencePhotoUri, ...(record.type === 'meal' ? [record.scalePhotoUri] : [])].filter(
        (uri, index, values): uri is string => Boolean(uri) && values.indexOf(uri) === index,
      ).length ? (
        <Card>
          <SectionTitle>Evidence photos</SectionTitle>
          <BodyText>Photos saved with this data point for visual review.</BodyText>
          {[record.evidencePhotoUri, ...(record.type === 'meal' ? [record.scalePhotoUri] : [])]
            .filter(
              (uri, index, values): uri is string => Boolean(uri) && values.indexOf(uri) === index,
            )
            .map((uri, index) => (
              <Image
                key={uri}
                accessible
                accessibilityLabel={
                  record.type === 'meal' && index === 1
                    ? 'Scale evidence photo'
                    : 'Record evidence photo'
                }
                source={{ uri }}
                style={{
                  width: '100%',
                  height: 240,
                  borderRadius: 14,
                  marginTop: spacing.small,
                }}
                contentFit="contain"
              />
            ))}
        </Card>
      ) : null}
      {record.type === 'insulin' ? (
        <Card>
          <SectionTitle>Recorded insulin</SectionTitle>
          <BodyText>
            {record.insulinName}
            {record.category ? ` · ${record.category}` : ''}
          </BodyText>
          <BodyText>This app does not validate the dose or recommend a next dose.</BodyText>
        </Card>
      ) : null}
      {record.type === 'meal' ? (
        <Card>
          <SectionTitle>Food details</SectionTitle>
          <BodyText>
            Food type: {record.components.map((component) => component.foodName).join(', ')}
          </BodyText>
          <BodyText>Weight: {record.confirmedWeightGrams ?? 'Not entered'} g</BodyText>
          <BodyText>Confidence: {record.nutrition.confidence}</BodyText>
          <BodyText>Provider: {record.nutrition.provider}</BodyText>
          {record.nutrition.sourceUrl ? (
            <AccessibleButton
              label={`Open nutrition source: ${record.nutrition.sourceName ?? 'web source'}`}
              variant="secondary"
              onPress={() => void Linking.openURL(record.nutrition.sourceUrl!)}
            />
          ) : null}
        </Card>
      ) : null}
      {record.notes ? (
        <Card>
          <SectionTitle>Notes</SectionTitle>
          <BodyText>{record.notes}</BodyText>
        </Card>
      ) : null}
      <AccessibleButton label="Edit record" icon="pencil" onPress={edit} />
      <AccessibleButton
        label="Delete record"
        icon="trash"
        variant="destructive"
        onPress={confirmDelete}
      />
    </AppScreen>
  );
}
