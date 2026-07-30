import { Link } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { ChoiceRow } from '@/components/choice-row';
import { FormField } from '@/components/form-field';
import { getPreferences, setPreference } from '@/database/preferences';
import { deleteAllRecords } from '@/database/repository';
import type { GlucoseUnit, WeightUnit } from '@/domain/models';
import { deleteAllRecordPhotos } from '@/services/photos';

export function SettingsScreen() {
  const db = useSQLiteContext();
  const [glucoseUnit, setGlucoseUnit] = useState<GlucoseUnit>('mg/dL');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    void getPreferences(db).then((preferences) => {
      setGlucoseUnit(preferences.glucoseUnit);
      setWeightUnit(preferences.weightUnit);
    });
  }, [db]);

  async function changeGlucoseUnit(value: GlucoseUnit) {
    setGlucoseUnit(value);
    await setPreference(db, 'glucoseUnit', value);
  }

  async function changeWeightUnit(value: WeightUnit) {
    setWeightUnit(value);
    await setPreference(db, 'weightUnit', value);
  }

  function deleteAll() {
    if (confirmation !== 'DELETE') return;
    Alert.alert(
      'Delete all app data?',
      'Every glucose, weight, insulin, and meal record plus retained evidence photos will be permanently removed from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all data',
          style: 'destructive',
          onPress: async () => {
            await deleteAllRecords(db);
            await deleteAllRecordPhotos();
            setConfirmation('');
            Alert.alert('All app data deleted');
          },
        },
      ],
    );
  }

  return (
    <AppScreen>
      <Card>
        <SectionTitle>Preferred units</SectionTitle>
        <BodyText>New forms use these units. Existing records keep their original unit.</BodyText>
      </Card>
      <ChoiceRow
        label="Blood glucose unit"
        values={['mg/dL', 'mmol/L'] as const}
        selected={glucoseUnit}
        onChange={(value) => void changeGlucoseUnit(value)}
      />
      <ChoiceRow
        label="Weight unit"
        values={['kg', 'lb'] as const}
        selected={weightUnit}
        onChange={(value) => void changeWeightUnit(value)}
      />
      <Link href="/privacy" asChild>
        <AccessibleButton
          label="Privacy and medical boundaries"
          variant="secondary"
          icon="hand.raised.fill"
        />
      </Link>
      <Card>
        <SectionTitle>Delete all app data</SectionTitle>
        <BodyText>Type DELETE below, then use the delete button. This cannot be undone.</BodyText>
        <FormField
          label="Confirmation"
          value={confirmation}
          onChangeText={setConfirmation}
          autoCapitalize="characters"
        />
        <AccessibleButton
          label="Delete all app data"
          variant="destructive"
          icon="trash"
          disabled={confirmation !== 'DELETE'}
          onPress={deleteAll}
        />
      </Card>
    </AppScreen>
  );
}
