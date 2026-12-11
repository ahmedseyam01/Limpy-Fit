import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { emptySyncData, normalizeSyncData, type SyncData } from '../../shared/sync.js';
import { getAuthSecret } from './auth.js';

/**
 * Persistent store behind /api/sync. Data is encrypted (AES-256-GCM, key derived from AUTH_SECRET)
 * before it leaves the server, so the storage alone reveals nothing.
 *
 * Production uses Upstash Redis (Vercel → Storage → Upstash Redis adds KV_REST_API_URL and
 * KV_REST_API_TOKEN). restful-api.dev now rejects bodies over ~1 KB, so it can no longer hold the
 * data; it is only read once, to carry over what was saved there before.
 */
const LEGACY_STORE_URL = 'https://api.restful-api.dev/objects/ff8081819ff5b110019ffca18b3114bd';

/** The store could not be read; callers must not save, or they could overwrite real data. */
export class StoreUnavailableError extends Error {}

let memoryStore: SyncData | null = null;
const useMemoryStore = () => process.env.SYNC_STORE_MEMORY === '1';
const storeUrl = () => process.env.SYNC_STORE_URL || LEGACY_STORE_URL;

const REDIS_KEY = 'limbyfit:data';
const redisConfig = () => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
};

/** Runs one Redis command over Upstash's REST API. */
async function redis(command: string[]): Promise<unknown> {
  const cfg = redisConfig()!;
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  const json = (await res.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!res.ok || json.error) throw new StoreUnavailableError(`Redis ${command[0]} failed: ${json.error ?? res.status}`);
  return json.result;
}

const encryptionKey = () => createHash('sha256').update(`limby-store:${getAuthSecret()}`).digest();

function encrypt(data: SyncData): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(b => b.toString('base64')).join('.');
}

function decrypt(payload: string): SyncData {
  const [iv, tag, body] = payload.split('.').map(p => Buffer.from(p, 'base64'));
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  return normalizeSyncData(JSON.parse(json));
}

async function putRemote(data: SyncData): Promise<void> {
  const res = await fetch(storeUrl(), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'LimpyFitDataStore', data: { enc: encrypt(data) } })
  });
  if (!res.ok) throw new StoreUnavailableError(`Store write failed (${res.status})`);
}

/** Reads the old restful-api.dev object (encrypted or plain), used before Redis existed. */
async function readLegacy(): Promise<SyncData> {
  let json: { data?: { enc?: string } & Partial<SyncData> };
  try {
    const res = await fetch(storeUrl(), { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`status ${res.status}`);
    json = await res.json();
  } catch (err) {
    throw new StoreUnavailableError(`Store read failed: ${(err as Error).message}`);
  }

  const raw = json?.data;
  if (!raw) return emptySyncData();
  if (typeof raw.enc === 'string') {
    try {
      return decrypt(raw.enc);
    } catch {
      // Wrong AUTH_SECRET or corrupted data: refuse to continue rather than overwrite it.
      throw new StoreUnavailableError('Store could not be decrypted (was AUTH_SECRET changed?)');
    }
  }
  return normalizeSyncData(raw);
}

export async function readStore(): Promise<SyncData> {
  if (useMemoryStore()) return structuredClone(memoryStore ?? emptySyncData());

  if (redisConfig()) {
    const stored = await redis(['GET', REDIS_KEY]);
    if (typeof stored === 'string') {
      try {
        return decrypt(stored);
      } catch {
        throw new StoreUnavailableError('Store could not be decrypted (was AUTH_SECRET changed?)');
      }
    }
    // Nothing in Redis yet: start from whatever the old store held, and copy it over.
    const legacy = await readLegacy().catch(() => emptySyncData());
    await redis(['SET', REDIS_KEY, encrypt(legacy)]);
    return legacy;
  }

  const legacy = await readLegacy();
  return legacy;
}

export async function writeStore(data: SyncData): Promise<void> {
  if (useMemoryStore()) {
    memoryStore = structuredClone(data);
    return;
  }
  if (redisConfig()) {
    await redis(['SET', REDIS_KEY, encrypt(data)]);
    return;
  }
  await putRemote(data);
}
