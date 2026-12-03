import * as Crypto from 'expo-crypto';
import { useEffect, useState } from 'react';

import { shrink, type PickedImage } from './photo-resize';
import type { StoredPhoto } from './photo-store';

/**
 * Trip photos in the browser live in IndexedDB, which has room for images where
 * localStorage does not. A photo's `ref` is its key in the store.
 */
const DATABASE = 'trip-photos';
const STORE = 'photos';

let opening: Promise<IDBDatabase> | null = null;

function database(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = action(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Object URLs for photos already read from the store, so each blob is loaded once. */
const urls = new Map<string, string>();

export async function importPhoto(image: PickedImage): Promise<StoredPhoto> {
  const resized = await shrink(image);
  const blob = await (await fetch(resized.uri)).blob();
  const ref = Crypto.randomUUID();
  await run('readwrite', (store) => store.put(blob, ref));
  // The resized image arrives as a temporary object URL; keep it for display.
  urls.set(ref, resized.uri);
  return { ref, width: resized.width, height: resized.height };
}

export function deletePhoto(ref: string): void {
  const url = urls.get(ref);
  if (url) URL.revokeObjectURL(url);
  urls.delete(ref);
  run('readwrite', (store) => store.delete(ref)).catch(() => {
    // Nothing to clean up if the photo was never stored.
  });
}

async function load(ref: string): Promise<string | null> {
  const cached = urls.get(ref);
  if (cached) return cached;
  const blob = await run<Blob | undefined>('readonly', (store) => store.get(ref));
  if (!blob) return null;
  // Another caller may have loaded it while this one was waiting.
  const url = urls.get(ref) ?? URL.createObjectURL(blob);
  urls.set(ref, url);
  return url;
}

export function usePhotoUri(ref: string): string | null {
  const [loaded, setLoaded] = useState<{ ref: string; uri: string | null } | null>(null);

  useEffect(() => {
    let current = true;
    load(ref)
      .catch(() => null)
      .then((uri) => {
        if (current) setLoaded({ ref, uri });
      });
    return () => {
      current = false;
    };
  }, [ref]);

  return urls.get(ref) ?? (loaded?.ref === ref ? loaded.uri : null);
}
