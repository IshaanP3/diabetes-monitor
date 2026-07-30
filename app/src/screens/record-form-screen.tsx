import DateTimePicker from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { CameraCapture } from '@/components/camera-capture';
import { ChoiceRow } from '@/components/choice-row';
import { FormField } from '@/components/form-field';
import { getPreferences, setPreference } from '@/database/preferences';
import {
  createRecord,
  findLikelyDuplicate,
  getInsulinNames,
  getRecord,
  updateRecord,
} from '@/database/repository';
import { formatDateTime, formatRecordValue, recordTypeLabels } from '@/domain/format';
import type {
  GlucoseUnit,
  HealthRecord,
  InsulinCategory,
  MealContext,
  NewHealthRecord,
  WeightUnit,
} from '@/domain/models';
import { parseLocalizedPositiveNumber, requiredText } from '@/domain/validation';
import {
  deletePhoto,
  discardTemporaryPhoto,
  isRetainedPhoto,
  retainRecordPhoto,
} from '@/services/photos';
import { colors, spacing } from '@/theme/tokens';

const glucoseContexts = ['Before meal', 'After meal', 'Fasting', 'Bedtime', 'Other'] as const;
const insulinCategories = ['Rapid-acting', 'Long-acting', 'Other'] as const;

function eventMetadata(eventAt: number) {
  return {
    eventAt,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'local',
    timezoneOffsetMinutes: -new Date(eventAt).getTimezoneOffset(),
    source: 'manual' as const,
  };
}

export function RecordFormScreen({ type }: { type: 'glucose' | 'weight' | 'insulin' }) {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [existing, setExisting] = useState<HealthRecord>();
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState<GlucoseUnit | WeightUnit>(type === 'glucose' ? 'mg/dL' : 'kg');
  const [context, setContext] = useState<MealContext>();
  const [insulinName, setInsulinName] = useState('');
  const [category, setCategory] = useState<InsulinCategory>();
  const [recentInsulinNames, setRecentInsulinNames] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [eventAt, setEventAt] = useState(new Date());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [evidencePhoto, setEvidencePhoto] = useState<string>();
  const [capturingPhoto, setCapturingPhoto] = useState(false);

  useEffect(() => {
    void getPreferences(db).then((preferences) => {
      if (!id) setUnit(type === 'glucose' ? preferences.glucoseUnit : preferences.weightUnit);
    });
    if (type === 'insulin') void getInsulinNames(db).then(setRecentInsulinNames);
  }, [db, id, type]);

  useEffect(() => {
    if (!id) return;
    void getRecord(db, id).then((record) => {
      if (!record || record.type !== type) return;
      setExisting(record);
      setEventAt(new Date(record.eventAt));
      setNotes(record.notes ?? '');
      setEvidencePhoto(record.evidencePhotoUri);
      if (record.type === 'glucose') {
        setValue(String(record.value));
        setUnit(record.unit);
        setContext(record.context);
      } else if (record.type === 'weight') {
        setValue(String(record.value));
        setUnit(record.unit);
      } else if (record.type === 'insulin') {
        setValue(String(record.doseUnits));
        setInsulinName(record.insulinName);
        setCategory(record.category);
      }
    });
  }, [db, id, type]);

  function buildCandidate(): NewHealthRecord | null {
    const parsed = parseLocalizedPositiveNumber(value);
    const nextErrors: Record<string, string> = {};
    if (parsed.error) nextErrors.value = parsed.error;
    if (type === 'insulin') {
      const nameError = requiredText(insulinName, 'insulin name or type');
      if (nameError) nextErrors.insulinName = nameError;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || parsed.value == null) return null;

    const common = {
      ...eventMetadata(eventAt.getTime()),
      notes: notes.trim() || undefined,
      evidencePhotoUri: evidencePhoto,
    };
    if (type === 'glucose') {
      return { ...common, type, value: parsed.value, unit: unit as GlucoseUnit, context };
    }
    if (type === 'weight') {
      return { ...common, type, value: parsed.value, unit: unit as WeightUnit };
    }
    return {
      ...common,
      type,
      insulinName: insulinName.trim(),
      doseUnits: parsed.value,
      category,
    };
  }

  async function commit(candidate: NewHealthRecord, allowDuplicate = false) {
    setSaving(true);
    let newlyRetainedPhoto: string | undefined;
    try {
      const duplicate = await findLikelyDuplicate(db, candidate, existing?.id);
      if (duplicate && !allowDuplicate) {
        Alert.alert(
          'Possible duplicate',
          `A matching record already exists at ${formatDateTime(duplicate.eventAt)}. Save this record anyway?`,
          [
            { text: 'Return to edit', style: 'cancel' },
            { text: 'Save anyway', onPress: () => void commit(candidate, true) },
          ],
        );
        return;
      }

      const retainedPhoto =
        candidate.evidencePhotoUri && !isRetainedPhoto(candidate.evidencePhotoUri)
          ? await retainRecordPhoto(candidate.evidencePhotoUri, candidate.type)
          : candidate.evidencePhotoUri;
      if (retainedPhoto !== candidate.evidencePhotoUri) newlyRetainedPhoto = retainedPhoto;
      const finalCandidate = { ...candidate, evidencePhotoUri: retainedPhoto };

      if (existing) {
        await updateRecord(db, {
          ...finalCandidate,
          id: existing.id,
          createdAt: existing.createdAt,
          modifiedAt: Date.now(),
        } as HealthRecord);
        if (
          existing.evidencePhotoUri &&
          existing.evidencePhotoUri !== finalCandidate.evidencePhotoUri
        ) {
          await deletePhoto(existing.evidencePhotoUri);
        }
      } else {
        await createRecord(db, finalCandidate, true);
      }

      if (type === 'glucose') await setPreference(db, 'glucoseUnit', unit);
      if (type === 'weight') await setPreference(db, 'weightUnit', unit);
      const preview: HealthRecord = {
        ...finalCandidate,
        id: existing?.id ?? 'preview',
        createdAt: existing?.createdAt ?? Date.now(),
        modifiedAt: Date.now(),
      } as HealthRecord;
      Alert.alert(
        'Saved',
        `${recordTypeLabels[type]} recorded.\n\n${formatRecordValue(preview)}\n${formatDateTime(preview.eventAt)}`,
        [{ text: 'View log', onPress: () => router.replace('/(tabs)/(log)') }],
      );
    } catch (caught) {
      if (newlyRetainedPhoto) await deletePhoto(newlyRetainedPhoto);
      Alert.alert('Could not save', caught instanceof Error ? caught.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function reviewAndSave() {
    const candidate = buildCandidate();
    if (!candidate) return;
    const preview: HealthRecord = {
      ...candidate,
      id: 'preview',
      createdAt: Date.now(),
      modifiedAt: Date.now(),
    } as HealthRecord;
    Alert.alert(
      existing ? 'Review changes' : 'Review before saving',
      `${formatRecordValue(preview)}\n${formatDateTime(preview.eventAt)}${notes.trim() ? `\nNotes: ${notes.trim()}` : ''}`,
      [
        { text: 'Go back', style: 'cancel' },
        { text: existing ? 'Save changes' : 'Save record', onPress: () => void commit(candidate) },
      ],
    );
  }

  if (capturingPhoto) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <CameraCapture
          onCancel={() => setCapturingPhoto(false)}
          onCaptured={(uri) => {
            if (evidencePhoto && !isRetainedPhoto(evidencePhoto)) {
              void discardTemporaryPhoto(evidencePhoto);
            }
            setEvidencePhoto(uri);
            setCapturingPhoto(false);
          }}
        />
      </>
    );
  }

  return (
    <AppScreen>
      <Stack.Screen options={{ headerShown: true }} />
      <Card>
        <SectionTitle>
          {existing ? `Edit ${recordTypeLabels[type].toLowerCase()}` : recordTypeLabels[type]}
        </SectionTitle>
        <BodyText>
          Enter the value exactly as shown. Charts may show a general glucose-range warning, but
          personalized targets must come from a clinician.
        </BodyText>
      </Card>

      {type === 'insulin' && recentInsulinNames.length ? (
        <ChoiceRow
          label="Recent insulin names"
          values={recentInsulinNames.slice(0, 4)}
          selected={recentInsulinNames.includes(insulinName) ? insulinName : undefined}
          onChange={setInsulinName}
        />
      ) : null}

      {type === 'insulin' ? (
        <FormField
          label="Insulin name or type"
          value={insulinName}
          onChangeText={setInsulinName}
          error={errors.insulinName}
          autoCapitalize="words"
          returnKeyType="next"
        />
      ) : null}

      <FormField
        label={
          type === 'insulin'
            ? 'Dose amount in units'
            : type === 'glucose'
              ? 'Glucose value'
              : 'Weight'
        }
        value={value}
        onChangeText={setValue}
        error={errors.value}
        keyboardType="decimal-pad"
        inputMode="decimal"
        maxLength={12}
        help="Use digits and one optional decimal separator."
      />

      {type === 'glucose' ? (
        <>
          <ChoiceRow
            label="Unit"
            values={['mg/dL', 'mmol/L'] as const}
            selected={unit as GlucoseUnit}
            onChange={setUnit}
          />
          <ChoiceRow
            label="Timing (optional)"
            values={glucoseContexts}
            selected={context}
            onChange={setContext}
          />
        </>
      ) : null}
      {type === 'weight' ? (
        <ChoiceRow
          label="Unit"
          values={['kg', 'lb'] as const}
          selected={unit as WeightUnit}
          onChange={setUnit}
        />
      ) : null}
      {type === 'insulin' ? (
        <ChoiceRow
          label="Category (optional)"
          values={insulinCategories}
          selected={category}
          onChange={setCategory}
        />
      ) : null}

      <Card>
        <SectionTitle>Evidence photo (optional)</SectionTitle>
        <BodyText>
          Photograph the meter, scale, insulin label, or other evidence for this data point. The
          photo stays linked to the saved record on this device.
        </BodyText>
        <AccessibleButton
          label={evidencePhoto ? 'Replace evidence photo' : 'Take evidence photo'}
          icon="camera.fill"
          variant="secondary"
          onPress={() => setCapturingPhoto(true)}
        />
        {evidencePhoto ? (
          <>
            <Image
              source={{ uri: evidencePhoto }}
              style={{ width: '100%', height: 190, borderRadius: 14 }}
              contentFit="cover"
            />
            <AccessibleButton
              label="Remove evidence photo"
              icon="trash"
              variant="secondary"
              onPress={() => {
                if (!isRetainedPhoto(evidencePhoto)) void discardTemporaryPhoto(evidencePhoto);
                setEvidencePhoto(undefined);
              }}
            />
          </>
        ) : null}
      </Card>

      <Card>
        <SectionTitle>Date and time</SectionTitle>
        <BodyText>Change these controls to enter an older record.</BodyText>
        <View style={{ gap: spacing.small }}>
          <Text selectable style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
            Date
          </Text>
          <DateTimePicker
            accessibilityLabel="Record date"
            value={eventAt}
            mode="date"
            display="default"
            maximumDate={new Date()}
            onChange={(_, selected) => selected && setEventAt(selected)}
          />
          <Text selectable style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
            Time
          </Text>
          <DateTimePicker
            accessibilityLabel="Record time"
            value={eventAt}
            mode="time"
            display="default"
            onChange={(_, selected) => selected && setEventAt(selected)}
          />
        </View>
      </Card>

      <FormField
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={4}
        style={{ minHeight: 110, textAlignVertical: 'top' }}
      />
      <AccessibleButton
        label={existing ? 'Review changes' : 'Review and save'}
        hint="Shows a confirmation summary before saving"
        icon="checkmark.circle.fill"
        disabled={saving}
        onPress={reviewAndSave}
      />
    </AppScreen>
  );
}
