/** Uploaded meshes live in IndexedDB: they are far too big for localStorage. */
import type { LoadedModel } from "../engine/geometry";

export interface StoredUpload {
  id: string;
  name: string;
  model: LoadedModel;
}

const memory = new Map<string, StoredUpload>();
let db: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("modelly", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("uploads", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return db;
}

const asPromise = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export async function putUpload(upload: StoredUpload): Promise<void> {
  memory.set(upload.id, upload);
  try {
    await asPromise((await open()).transaction("uploads", "readwrite").objectStore("uploads").put(upload));
  } catch {
    // Private mode or a full disk: the model still works until the tab closes.
  }
}

export async function getUpload(id: string): Promise<StoredUpload | null> {
  const hit = memory.get(id);
  if (hit) return hit;
  try {
    return (await asPromise((await open()).transaction("uploads").objectStore("uploads").get(id))) ?? null;
  } catch {
    return null;
  }
}
