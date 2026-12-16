import type { ClientPhotoResponseDTO } from "@/types/photo.types";

const DB_NAME = "lumiere_offline_db";
const DB_VERSION = 1;
const STORE_NAME = "album_photos";

function openPhotoDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGetAlbumPhotos(
  albumId: string
): Promise<ClientPhotoResponseDTO[] | null> {
  if (!albumId) return null;
  const db = await openPhotoDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(albumId);
      req.onsuccess = () => {
        const val = req.result;
        resolve(Array.isArray(val) ? (val as ClientPhotoResponseDTO[]) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSaveAlbumPhotos(
  albumId: string,
  photos: ClientPhotoResponseDTO[]
): Promise<void> {
  if (!albumId) return;
  const db = await openPhotoDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(photos, albumId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
