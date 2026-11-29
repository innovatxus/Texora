import type { z } from "zod";
import type { PersistStorage, StorageValue } from "zustand/middleware";
import { notifyBrowserStateChanged } from "@/lib/browser/storage";
import { isGranted } from "./consent-record";
import { currentConsent } from "./cookies.client";
import {
  STORAGE,
  type ConsentCategory,
  type FamilyStorageId,
  type SingleStorageId,
  type StorageEntry,
} from "./registry";

/**
 * Safe local and session storage for registered keys. Values are kept in a
 * versioned envelope `{ v, at, d }`, checked with Zod on every read, expired
 * after the registry's lifetime and capped in size. Anything corrupt, from
 * another version or expired is dropped quietly.
 *
 * Optional categories are only written once the visitor has consented. Until
 * then, and when storage is blocked (private browsing, quota), values live in
 * memory for this page view, so features keep working without being saved.
 */

interface Envelope {
  v: number;
  /** When it was written (ms since epoch). */
  at: number;
  d: unknown;
}

const memory = new Map<string, string>();
const memoryKey = (entry: StorageEntry, key: string) => `${entry.kind}:${key}`;

function area(entry: StorageEntry): Storage | null {
  try {
    return entry.kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function getStored(entry: StorageEntry, key: string): string | null {
  try {
    return area(entry)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function removeStored(entry: StorageEntry, key: string): void {
  memory.delete(memoryKey(entry, key));
  try {
    area(entry)?.removeItem(key);
  } catch {
    // Blocked storage has nothing to remove.
  }
}

const allowed = (category: ConsentCategory) => isGranted(currentConsent(), category);

function parseEnvelope(raw: string): Envelope | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (
      value &&
      typeof value === "object" &&
      "v" in value &&
      typeof value.v === "number" &&
      "at" in value &&
      typeof value.at === "number" &&
      "d" in value
    ) {
      return { v: value.v, at: value.at, d: value.d };
    }
  } catch {
    return null;
  }
  return null;
}

/** Converts a value written before the registry into an envelope. */
function fromLegacy(raw: string, format: "zustand" | "json" | "raw", now: number): Envelope | null {
  if (format === "raw") return { v: 1, at: now, d: raw };
  try {
    const value: unknown = JSON.parse(raw);
    if (format === "json") return { v: 1, at: now, d: value };
    if (value && typeof value === "object" && "state" in value) {
      const version = "version" in value && typeof value.version === "number" ? value.version : 0;
      return { v: version, at: now, d: value.state };
    }
  } catch {
    return null;
  }
  return null;
}

/** Writes an envelope: to storage when allowed and possible, otherwise to memory. */
function putEnvelope(entry: StorageEntry, key: string, envelope: Envelope): void {
  const raw = JSON.stringify(envelope);
  const slot = memoryKey(entry, key);
  if (raw.length > entry.maxBytes) return;
  let saved = false;
  if (allowed(entry.category)) {
    try {
      const target = area(entry);
      if (target) {
        target.setItem(key, raw);
        saved = true;
      }
    } catch {
      saved = false;
    }
  }
  if (saved) memory.delete(slot);
  else memory.set(slot, raw);
}

/** The stored envelope, moving a pre-registry value across once (when allowed). */
function loadEnvelope(entry: StorageEntry, key: string, legacyKey: string | null): Envelope | null {
  const raw = memory.get(memoryKey(entry, key)) ?? getStored(entry, key);
  if (raw !== null) {
    const envelope = parseEnvelope(raw);
    if (!envelope) removeStored(entry, key);
    return envelope;
  }
  if (!entry.legacy || !legacyKey) return null;
  const old = getStored(entry, legacyKey);
  if (old === null) return null;
  if (!allowed(entry.category)) {
    // Written before consent was asked: dropped once the visitor has chosen.
    if (currentConsent()) removeStored(entry, legacyKey);
    return null;
  }
  removeStored(entry, legacyKey);
  const envelope = fromLegacy(old, entry.legacy.format, Date.now());
  if (envelope) putEnvelope(entry, key, envelope);
  return envelope;
}

function expired(entry: StorageEntry, envelope: Envelope, now: number): boolean {
  return entry.maxAgeSeconds !== null && now - envelope.at > entry.maxAgeSeconds * 1000;
}

export interface StoredItem<T> {
  /** The browser key. */
  readonly key: string;
  /** The value, or null when missing, invalid, from another version or expired. */
  read(): T | null;
  write(value: T): void;
  remove(): void;
  /** `read()`, stable between changes (for useSyncExternalStore). */
  snapshot(): T | null;
}

interface ItemOptions<T> {
  schema: z.ZodType<T>;
  /** Schema version; values from other versions are dropped. */
  version: number;
  /** Upgrades values from older versions (including pre-registry values, version 1). */
  migrate?: (data: unknown, fromVersion: number) => unknown;
}

function makeItem<T>(entry: StorageEntry, suffix: string, options: ItemOptions<T>): StoredItem<T> {
  const key = entry.name + suffix;
  const legacyKey = entry.legacy ? entry.legacy.name + suffix : null;
  let lastRaw: string | null | undefined;
  let lastValue: T | null = null;

  const read = (): T | null => {
    const envelope = loadEnvelope(entry, key, legacyKey);
    if (!envelope) return null;
    if (expired(entry, envelope, Date.now())) {
      removeStored(entry, key);
      return null;
    }
    let data = envelope.d;
    if (envelope.v !== options.version) {
      if (!options.migrate || envelope.v > options.version) {
        removeStored(entry, key);
        return null;
      }
      data = options.migrate(data, envelope.v);
    }
    const parsed = options.schema.safeParse(data);
    if (!parsed.success) {
      removeStored(entry, key);
      return null;
    }
    return parsed.data;
  };

  return {
    key,
    read,
    write(value) {
      putEnvelope(entry, key, { v: options.version, at: Date.now(), d: value });
      notifyBrowserStateChanged();
    },
    remove() {
      removeStored(entry, key);
      notifyBrowserStateChanged();
    },
    snapshot() {
      const raw = memory.get(memoryKey(entry, key)) ?? getStored(entry, key);
      if (raw === lastRaw && raw !== null) return lastValue;
      lastValue = read();
      lastRaw = memory.get(memoryKey(entry, key)) ?? getStored(entry, key);
      return lastValue;
    },
  };
}

/** A registered key holding one value. */
export function storedItem<T>(id: SingleStorageId, options: ItemOptions<T>): StoredItem<T> {
  return makeItem(STORAGE[id], "", options);
}

/** A registered family of keys, one per id (e.g. per order). */
export function storedFamily<T>(
  id: FamilyStorageId,
  options: ItemOptions<T>,
): (suffix: string) => StoredItem<T> {
  const cache = new Map<string, StoredItem<T>>();
  return (suffix) => {
    let item = cache.get(suffix);
    if (!item) {
      item = makeItem(STORAGE[id], suffix, options);
      cache.set(suffix, item);
    }
    return item;
  };
}

/**
 * Storage for a zustand `persist` store, through the registry: validated,
 * versioned, expiring and consent-gated like every other key. Values from an
 * older store version are passed to the store's own `migrate`.
 */
export function persistStorage<S>(
  id: SingleStorageId,
  schema: z.ZodType<S>,
  version: number,
): PersistStorage<S> {
  const entry: StorageEntry = STORAGE[id];
  const legacyKey = entry.legacy?.name ?? null;
  return {
    getItem: (): StorageValue<S> | null => {
      const envelope = loadEnvelope(entry, entry.name, legacyKey);
      if (!envelope) return null;
      if (expired(entry, envelope, Date.now()) || envelope.v > version) {
        removeStored(entry, entry.name);
        return null;
      }
      if (envelope.v < version) {
        // The store's migrate upgrades it; it must at least be an object.
        if (!envelope.d || typeof envelope.d !== "object") return null;
        return { state: envelope.d as S, version: envelope.v };
      }
      const parsed = schema.safeParse(envelope.d);
      if (!parsed.success) {
        removeStored(entry, entry.name);
        return null;
      }
      return { state: parsed.data, version };
    },
    setItem: (_name, value) => {
      putEnvelope(entry, entry.name, {
        v: value.version ?? version,
        at: Date.now(),
        d: value.state,
      });
      notifyBrowserStateChanged();
    },
    removeItem: () => {
      removeStored(entry, entry.name);
      notifyBrowserStateChanged();
    },
  };
}

function keysWithPrefix(storage: Storage, prefix: string): string[] {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  return keys;
}

/**
 * Deletes everything stored for a category (current and pre-registry keys),
 * e.g. when the visitor withdraws consent. Necessary storage is never cleared.
 */
export function clearCategory(category: ConsentCategory): void {
  if (category === "necessary") return;
  for (const entry of Object.values(STORAGE) as StorageEntry[]) {
    if (entry.category !== category) continue;
    const names = [entry.name, ...(entry.legacy ? [entry.legacy.name] : [])];
    const matches = (key: string) =>
      names.some((name) => (entry.family ? key.startsWith(name) : key === name));
    for (const slot of [...memory.keys()]) {
      const [kind, ...rest] = slot.split(":");
      if (kind === entry.kind && matches(rest.join(":"))) memory.delete(slot);
    }
    const storage = area(entry);
    if (!storage) continue;
    try {
      const keys = entry.family
        ? names.flatMap((prefix) => keysWithPrefix(storage, prefix))
        : names;
      for (const key of keys) storage.removeItem(key);
    } catch {
      // Blocked storage holds nothing to clear.
    }
  }
  notifyBrowserStateChanged();
}

/** For tests: forget values held in memory. */
export function resetMemoryForTests(): void {
  memory.clear();
}
