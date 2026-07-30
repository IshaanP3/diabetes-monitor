import DateTimePicker from '@react-native-community/datetimepicker';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Linking, Text } from 'react-native';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { CameraCapture } from '@/components/camera-capture';
import { FoodTypeahead } from '@/components/food-typeahead';
import { FormField } from '@/components/form-field';
import { createRecord, findLikelyDuplicate, getRecord, updateRecord } from '@/database/repository';
import { formatDateTime } from '@/domain/format';
import type { MealEntry, NewHealthRecord, NutritionEstimate } from '@/domain/models';
import { parseLocalizedPositiveNumber, requiredText } from '@/domain/validation';
import {
  FOOD_CATALOG_SOURCE_NAME,
  type FoodCatalogItem,
  foodCatalogDetailsUrl,
  searchFoodCatalog,
} from '@/services/food-catalog';
import {
  deletePhoto,
  discardTemporaryPhoto,
  isRetainedPhoto,
  retainRecordPhoto,
} from '@/services/photos';
import { colors } from '@/theme/tokens';

type PhotoTarget = 'food' | 'scale';

export function MealFormScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [existing, setExisting] = useState<MealEntry>();
  const [title, setTitle] = useState('');
  const [foodName, setFoodName] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodCatalogItem>();
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [eventAt, setEventAt] = useState(new Date());
  const [foodPhoto, setFoodPhoto] = useState<string>();
  const [scalePhoto, setScalePhoto] = useState<string>();
  const [photoTarget, setPhotoTarget] = useState<PhotoTarget>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    void getRecord(db, id).then((record) => {
      if (!record || record.type !== 'meal') return;
      const component = record.components[0];
      const existingFoodName = component?.foodName ?? record.title;
      setExisting(record);
      setTitle(record.title);
      setFoodName(existingFoodName);
      setSelectedFood(
        searchFoodCatalog(existingFoodName, 20).find(
          (food) => food.name.toLocaleLowerCase() === existingFoodName.toLocaleLowerCase(),
        ),
      );
      setWeight(String(record.confirmedWeightGrams ?? component?.weightGrams ?? ''));
      setNotes(record.notes ?? '');
      setEventAt(new Date(record.eventAt));
      setFoodPhoto(record.evidencePhotoUri ?? record.mealPhotoUri);
      setScalePhoto(record.scalePhotoUri);
    });
  }, [db, id]);

  if (photoTarget) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <CameraCapture
          onCancel={() => setPhotoTarget(undefined)}
          onCaptured={(uri) => {
            const previous = photoTarget === 'food' ? foodPhoto : scalePhoto;
            if (previous && !isRetainedPhoto(previous)) void discardTemporaryPhoto(previous);
            if (photoTarget === 'food') setFoodPhoto(uri);
            else setScalePhoto(uri);
            setPhotoTarget(undefined);
          }}
        />
      </>
    );
  }

  function chooseFood(food: FoodCatalogItem) {
    setSelectedFood(food);
    setFoodName(food.name);
    if (!title.trim()) setTitle(food.name);
    setErrors((current) => ({ ...current, foodName: '' }));
  }

  function buildCandidate(): NewHealthRecord | null {
    const weightResult = parseLocalizedPositiveNumber(weight);
    const nextErrors: Record<string, string> = {};
    const titleError = requiredText(title, 'meal or snack name');
    if (titleError) nextErrors.title = titleError;
    if (!selectedFood || selectedFood.name !== foodName) {
      nextErrors.foodName = 'Choose a food type from the USDA list.';
    }
    if (weightResult.error) nextErrors.weight = weightResult.error;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !selectedFood || weightResult.value == null) return null;

    const ratio = weightResult.value / 100;
    const nutrition: NutritionEstimate = {
      carbohydratesGrams: selectedFood.carbohydrate * ratio,
      sugarGrams: selectedFood.sugar * ratio,
      confidence: 'medium',
      provider: FOOD_CATALOG_SOURCE_NAME,
      sourceName: `USDA FoodData Central food ${selectedFood.id}`,
      sourceUrl: foodCatalogDetailsUrl(selectedFood.id),
      isEstimate: true,
    };

    return {
      type: 'meal',
      eventAt: eventAt.getTime(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'local',
      timezoneOffsetMinutes: -eventAt.getTimezoneOffset(),
      notes: notes.trim() || undefined,
      source: 'manual',
      evidencePhotoUri: foodPhoto,
      title: title.trim(),
      confirmedWeightGrams: weightResult.value,
      mealPhotoUri: foodPhoto,
      scalePhotoUri: scalePhoto,
      retainPhotos: Boolean(foodPhoto || scalePhoto),
      components: [
        {
          id: existing?.components[0]?.id ?? `component-${Date.now().toString(36)}`,
          mealId: existing?.id ?? '',
          foodName: selectedFood.name,
          weightGrams: weightResult.value,
          carbohydratesGrams: nutrition.carbohydratesGrams,
          sugarGrams: nutrition.sugarGrams,
          confidence: nutrition.confidence,
          source: 'manual',
        },
      ],
      nutrition,
    };
  }

  async function commit(candidate: NewHealthRecord, allowDuplicate = false) {
    if (candidate.type !== 'meal') return;
    setSaving(true);
    const newlyRetained: string[] = [];
    try {
      const duplicate = await findLikelyDuplicate(db, candidate, existing?.id);
      if (duplicate && !allowDuplicate) {
        Alert.alert('Possible duplicate', 'A meal with this name and time already exists.', [
          { text: 'Return to edit', style: 'cancel' },
          { text: 'Save anyway', onPress: () => void commit(candidate, true) },
        ]);
        return;
      }

      const savedFoodPhoto = candidate.mealPhotoUri
        ? await retainRecordPhoto(candidate.mealPhotoUri, 'food')
        : undefined;
      const savedScalePhoto = candidate.scalePhotoUri
        ? await retainRecordPhoto(candidate.scalePhotoUri, 'scale')
        : undefined;
      if (savedFoodPhoto && savedFoodPhoto !== candidate.mealPhotoUri) {
        newlyRetained.push(savedFoodPhoto);
      }
      if (savedScalePhoto && savedScalePhoto !== candidate.scalePhotoUri) {
        newlyRetained.push(savedScalePhoto);
      }
      const finalCandidate: NewHealthRecord = {
        ...candidate,
        evidencePhotoUri: savedFoodPhoto,
        mealPhotoUri: savedFoodPhoto,
        scalePhotoUri: savedScalePhoto,
        retainPhotos: Boolean(savedFoodPhoto || savedScalePhoto),
      };

      if (existing) {
        await updateRecord(db, {
          ...finalCandidate,
          id: existing.id,
          createdAt: existing.createdAt,
          modifiedAt: Date.now(),
        } as MealEntry);
        const retainedNow = new Set([savedFoodPhoto, savedScalePhoto]);
        for (const oldPhoto of new Set([
          existing.evidencePhotoUri,
          existing.mealPhotoUri,
          existing.scalePhotoUri,
        ])) {
          if (oldPhoto && !retainedNow.has(oldPhoto)) await deletePhoto(oldPhoto);
        }
      } else {
        await createRecord(db, finalCandidate, true);
      }

      Alert.alert(
        'Saved',
        `${finalCandidate.title}\nEstimated carbohydrates: ${finalCandidate.nutrition.carbohydratesGrams.toFixed(1)} g\nEstimated sugar: ${finalCandidate.nutrition.sugarGrams.toFixed(1)} g`,
        [{ text: 'View log', onPress: () => router.replace('/(tabs)/(log)') }],
      );
    } catch (caught) {
      await Promise.allSettled(newlyRetained.map((uri) => deletePhoto(uri)));
      Alert.alert(
        'Could not save meal',
        caught instanceof Error ? caught.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  function reviewAndSave() {
    const candidate = buildCandidate();
    if (!candidate || candidate.type !== 'meal') return;
    Alert.alert(
      'Review meal or snack',
      `${candidate.title}\nFood type: ${candidate.components[0].foodName}\nFood weight: ${candidate.confirmedWeightGrams} g\nEstimated carbohydrates: ${candidate.nutrition.carbohydratesGrams.toFixed(1)} g\nEstimated sugar: ${candidate.nutrition.sugarGrams.toFixed(1)} g\nSource: ${FOOD_CATALOG_SOURCE_NAME}`,
      [
        { text: 'Go back', style: 'cancel' },
        {
          text: existing ? 'Save changes' : 'Save record',
          onPress: () => void commit(candidate),
        },
      ],
    );
  }

  const parsedWeight = parseLocalizedPositiveNumber(weight).value;
  const estimatedCarbohydrates =
    selectedFood && parsedWeight != null ? (selectedFood.carbohydrate * parsedWeight) / 100 : null;
  const estimatedSugar =
    selectedFood && parsedWeight != null ? (selectedFood.sugar * parsedWeight) / 100 : null;

  return (
    <AppScreen>
      <Stack.Screen options={{ headerShown: true }} />
      <FormField
        label="Meal or snack name"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
      />

      <Card>
        <SectionTitle>Evidence photos (optional)</SectionTitle>
        <BodyText>
          These photos stay linked to this data point so a clinician can inspect the food and scale
          display. They are not uploaded or analyzed.
        </BodyText>
        <AccessibleButton
          label={foodPhoto ? 'Replace food photo' : 'Photograph food'}
          icon="camera.fill"
          variant="secondary"
          onPress={() => setPhotoTarget('food')}
        />
        {foodPhoto ? (
          <>
            <Image
              source={{ uri: foodPhoto }}
              style={{ width: '100%', height: 180, borderRadius: 14 }}
              contentFit="cover"
            />
            <AccessibleButton
              label="Remove food photo"
              icon="trash"
              variant="secondary"
              onPress={() => {
                if (!isRetainedPhoto(foodPhoto)) void discardTemporaryPhoto(foodPhoto);
                setFoodPhoto(undefined);
              }}
            />
          </>
        ) : null}
        <AccessibleButton
          label={scalePhoto ? 'Replace scale photo' : 'Photograph scale display'}
          icon="camera.fill"
          variant="secondary"
          onPress={() => setPhotoTarget('scale')}
        />
        {scalePhoto ? (
          <>
            <Image
              source={{ uri: scalePhoto }}
              style={{ width: '100%', height: 150, borderRadius: 14 }}
              contentFit="cover"
            />
            <AccessibleButton
              label="Remove scale photo"
              icon="trash"
              variant="secondary"
              onPress={() => {
                if (!isRetainedPhoto(scalePhoto)) void discardTemporaryPhoto(scalePhoto);
                setScalePhoto(undefined);
              }}
            />
          </>
        ) : null}
      </Card>

      <FoodTypeahead
        value={foodName}
        selectedFood={selectedFood}
        error={errors.foodName}
        onChangeText={(value) => {
          setFoodName(value);
          setSelectedFood(undefined);
        }}
        onSelect={chooseFood}
      />

      {selectedFood ? (
        <Card>
          <SectionTitle>USDA values per 100 g</SectionTitle>
          <Text
            selectable
            style={{
              color: colors.text,
              fontSize: 18,
              lineHeight: 25,
              fontVariant: ['tabular-nums'],
            }}
          >
            Carbohydrate: {selectedFood.carbohydrate} g
          </Text>
          <Text
            selectable
            style={{
              color: colors.text,
              fontSize: 18,
              lineHeight: 25,
              fontVariant: ['tabular-nums'],
            }}
          >
            Total sugar: {selectedFood.sugar} g
          </Text>
          <AccessibleButton
            label="Open USDA food record"
            variant="secondary"
            onPress={() => void Linking.openURL(foodCatalogDetailsUrl(selectedFood.id))}
          />
        </Card>
      ) : null}

      <FormField
        label="Food weight in grams"
        value={weight}
        onChangeText={setWeight}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={errors.weight}
        help="Enter the number visible on the photographed scale or weigh the food manually."
      />

      {estimatedCarbohydrates != null && estimatedSugar != null ? (
        <Card>
          <SectionTitle>Estimated amount for this food weight</SectionTitle>
          <BodyText>
            {estimatedCarbohydrates.toFixed(1)} g carbohydrate · {estimatedSugar.toFixed(1)} g total
            sugar
          </BodyText>
        </Card>
      ) : null}

      <Card>
        <SectionTitle>Date and time</SectionTitle>
        <Text selectable style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
          Date
        </Text>
        <DateTimePicker
          value={eventAt}
          mode="date"
          maximumDate={new Date()}
          onChange={(_, date) => date && setEventAt(date)}
        />
        <Text selectable style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
          Time
        </Text>
        <DateTimePicker
          value={eventAt}
          mode="time"
          onChange={(_, date) => date && setEventAt(date)}
        />
      </Card>

      <FormField
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        multiline
        style={{ minHeight: 100 }}
      />
      <AccessibleButton
        label={existing ? 'Review changes' : 'Review and save'}
        icon="checkmark.circle.fill"
        disabled={saving}
        onPress={reviewAndSave}
      />
      <BodyText>Recorded time: {formatDateTime(eventAt.getTime())}</BodyText>
    </AppScreen>
  );
}
