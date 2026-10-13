// IndexedDB storage for trips saved on this device. Browser-only: call from effects/handlers.
import type { Trip } from "./trips";

export type OfflineTrip = Trip & { savedAt: string; pendingSync: boolean };

const DB = "yatra-offline";
const STORE = "trips";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const saveOffline = (t: Trip, pendingSync = false) =>
  tx("readwrite", (s) => s.put({ ...t, savedAt: new Date().toISOString(), pendingSync } satisfies OfflineTrip));
export const getOffline = (id: string) => tx<OfflineTrip | undefined>("readonly", (s) => s.get(id));
export const listOffline = () => tx<OfflineTrip[]>("readonly", (s) => s.getAll());
export const removeOffline = (id: string) => tx("readwrite", (s) => s.delete(id));
