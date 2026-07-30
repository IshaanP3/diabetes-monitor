import { Directory, File, Paths } from 'expo-file-system';

import type { HealthRecord } from '@/domain/models';

const PHOTO_DIRECTORY = new Directory(Paths.document, 'record-photos');
const LEGACY_PHOTO_DIRECTORY = new Directory(Paths.document, 'meal-photos');

export function isRetainedPhoto(uri: string): boolean {
  return uri.includes('/record-photos/') || uri.includes('/meal-photos/');
}

export async function retainRecordPhoto(uri: string, label: string): Promise<string> {
  if (isRetainedPhoto(uri)) return uri;
  PHOTO_DIRECTORY.create({ idempotent: true, intermediates: true });
  const extension = new File(uri).extension || '.jpg';
  const destination = new File(
    PHOTO_DIRECTORY,
    `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`,
  );
  await new File(uri).copy(destination);
  return destination.uri;
}

export async function deletePhoto(uri?: string): Promise<void> {
  if (!uri) return;
  const file = new File(uri);
  if (file.exists) await file.delete();
}

export async function deleteRecordPhotos(record: HealthRecord): Promise<void> {
  const uris = new Set([
    record.evidencePhotoUri,
    ...(record.type === 'meal' ? [record.mealPhotoUri, record.scalePhotoUri] : []),
  ]);
  for (const uri of uris) {
    await deletePhoto(uri);
  }
}

export async function deleteAllRecordPhotos(): Promise<void> {
  if (PHOTO_DIRECTORY.exists) await PHOTO_DIRECTORY.delete();
  if (LEGACY_PHOTO_DIRECTORY.exists) await LEGACY_PHOTO_DIRECTORY.delete();
}

export async function discardTemporaryPhoto(uri?: string): Promise<void> {
  if (!uri || isRetainedPhoto(uri)) return;
  await deletePhoto(uri);
}
