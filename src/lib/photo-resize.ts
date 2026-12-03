import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Longest edge kept for a stored photo: sharp on a phone, a few hundred kilobytes on disk. */
const MAX_EDGE = 1600;

export interface PickedImage {
  uri: string;
  width: number;
  height: number;
}

/** Re-encodes a picked image as a JPEG no larger than MAX_EDGE on its longest side. */
export async function shrink(image: PickedImage): Promise<PickedImage> {
  const context = ImageManipulator.manipulate(image.uri);
  if (Math.max(image.width, image.height) > MAX_EDGE) {
    context.resize(image.width >= image.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}
