import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

import { shrink, type PickedImage } from './photo-resize';

/**
 * Trip photos on iOS and Android live as files in the app's documents folder. A photo's
 * `ref` is its file name, not a full path, because the folder's location can change
 * between app updates.
 */
function photosDirectory(): Directory {
  const directory = new Directory(Paths.document, 'photos');
  if (!directory.exists) directory.create({ intermediates: true });
  return directory;
}

export interface StoredPhoto {
  ref: string;
  width: number;
  height: number;
}

/** Copies a picked image into the app's own storage and returns how to find it again. */
export async function importPhoto(image: PickedImage): Promise<StoredPhoto> {
  const resized = await shrink(image);
  const ref = `${Crypto.randomUUID()}.jpg`;
  await new File(resized.uri).copy(new File(photosDirectory(), ref));
  return { ref, width: resized.width, height: resized.height };
}

export function deletePhoto(ref: string): void {
  try {
    const file = new File(photosDirectory(), ref);
    if (file.exists) file.delete();
  } catch {
    // A file that is already gone needs no cleanup.
  }
}

/** A displayable URI for a stored photo, or null while it is loading (web only). */
export function usePhotoUri(ref: string): string | null {
  return new File(Paths.document, 'photos', ref).uri;
}
