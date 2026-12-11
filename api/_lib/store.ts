import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { emptySyncData, mergeSyncData, normalizeSyncData, type SyncData } from '../../shared/sync.js';
import type { CoachProfile, DietPlan, Trainee } from '../../src/types/nutrition.js';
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

/**
 * Redis layout: each trainee and each plan is its own hash field, so a save touches only what
 * changed and a poll reads one small revision key instead of the whole data set.
 */
const KEYS = {
  rev: 'limbyfit:rev',
  trainees: 'limbyfit:trainees',
  plans: 'limbyfit:plans',
  meta: 'limbyfit:meta',
  /** Whole-store blob from the first Redis version; read once to migrate. */
  blob: 'limbyfit:data'
};
const redisConfig = () => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
};

type Command = (string | number)[];

/** Runs Redis commands over Upstash's REST API; `atomic` wraps them in MULTI/EXEC. */
async function redis(commands: Command[], atomic = false): Promise<unknown[]> {
  const cfg = redisConfig()!;
  let res: Response;
  try {
    res = await fetch(`${cfg.url}/${atomic ? 'multi-exec' : 'pipeline'}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands)
    });
  } catch (err) {
    throw new StoreUnavailableError(`Redis unreachable: ${(err as Error).message}`);
  }
  const json = (await res.json().catch(() => null)) as { result?: unknown; error?: string }[] | { error?: string } | null;
  if (!res.ok || !Array.isArray(json)) {
    throw new StoreUnavailableError(`Redis failed: ${(json as { error?: string } | null)?.error ?? res.status}`);
  }
  const failed = json.find(r => r.error);
  if (failed) throw new StoreUnavailableError(`Redis ${String(commands[0]?.[0])} failed: ${failed.error}`);
  return json.map(r => r.result);
}

/** HGETALL result (flat [field, value, ...]) → decrypted values. */
function decryptHash<T>(flat: unknown): T[] {
  const list = Array.isArray(flat) ? (flat as string[]) : [];
  const out: T[] = [];
  for (let i = 1; i < list.length; i += 2) out.push(decryptJson<T>(list[i]));
  return out;
}

const encryptionKey = () => createHash('sha256').update(`limby-store:${getAuthSecret()}`).digest();

function encrypt(data: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map(b => b.toString('base64')).join('.');
}

function decryptJson<T>(payload: string): T {
  const [iv, tag, body] = payload.split('.').map(p => Buffer.from(p, 'base64'));
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  return JSON.parse(json) as T;
}
const decrypt = (payload: string): SyncData => normalizeSyncData(decryptJson<Partial<SyncData>>(payload));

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

type Meta = { deletedTraineeIds: string[]; coachProfile?: CoachProfile };

/** Copies the old data (Redis blob or restful-api.dev) into the per-item layout the first time. */
async function ensureMigrated(): Promise<void> {
  const [rev, blob] = await redis([['GET', KEYS.rev], ['GET', KEYS.blob]]);
  if (rev !== null && rev !== undefined) return;
  let data: SyncData;
  if (typeof blob === 'string') data = decrypt(blob);
  else data = await readLegacy().catch(() => emptySyncData());
  await writeAll(data);
}

async function writeAll(data: SyncData): Promise<void> {
  const cmds: Command[] = [['DEL', KEYS.trainees, KEYS.plans]];
  if (data.trainees.length) cmds.push(['HSET', KEYS.trainees, ...data.trainees.flatMap(t => [t.id, encrypt(t)])]);
  if (data.plans.length) cmds.push(['HSET', KEYS.plans, ...data.plans.flatMap(p => [p.traineeId, encrypt(p)])]);
  cmds.push(['SET', KEYS.meta, encrypt({ deletedTraineeIds: data.deletedTraineeIds, coachProfile: data.coachProfile } satisfies Meta)]);
  cmds.push(['SET', KEYS.rev, String(data.lastUpdated || Date.now())]);
  await redis(cmds, true);
}

const toNumber = (v: unknown) => Number(v) || 0;

/** Revision of the stored data; changes on every save. Cheap: one tiny read. */
export async function readRevision(): Promise<number> {
  if (useMemoryStore()) return memoryStore?.lastUpdated ?? 0;
  if (redisConfig()) {
    await ensureMigrated();
    const [rev] = await redis([['GET', KEYS.rev]]);
    return toNumber(rev);
  }
  return (await readLegacy()).lastUpdated;
}

export async function readStore(): Promise<SyncData> {
  if (useMemoryStore()) return structuredClone(memoryStore ?? emptySyncData());
  if (!redisConfig()) return readLegacy();

  await ensureMigrated();
  const [rev, trainees, plans, meta] = await redis([
    ['GET', KEYS.rev],
    ['HGETALL', KEYS.trainees],
    ['HGETALL', KEYS.plans],
    ['GET', KEYS.meta]
  ]);
  try {
    const m = typeof meta === 'string' ? decryptJson<Meta>(meta) : { deletedTraineeIds: [] };
    return normalizeSyncData({
      trainees: decryptHash<Trainee>(trainees),
      plans: decryptHash<DietPlan>(plans),
      deletedTraineeIds: m.deletedTraineeIds,
      coachProfile: m.coachProfile,
      lastUpdated: toNumber(rev)
    });
  } catch {
    throw new StoreUnavailableError('Store could not be decrypted (was AUTH_SECRET changed?)');
  }
}

/** One trainee's own record and plan plus the coach profile, without reading everyone else. */
export async function readTraineeScope(traineeId: string): Promise<SyncData | null> {
  if (!redisConfig() || useMemoryStore()) {
    const store = await readStore();
    const trainee = store.trainees.find(t => t.id === traineeId);
    if (!trainee) return null;
    return { ...store, trainees: [trainee], plans: store.plans.filter(p => p.traineeId === traineeId), deletedTraineeIds: [] };
  }
  await ensureMigrated();
  const [rev, trainee, plan, meta] = await redis([
    ['GET', KEYS.rev],
    ['HGET', KEYS.trainees, traineeId],
    ['HGET', KEYS.plans, traineeId],
    ['GET', KEYS.meta]
  ]);
  if (typeof trainee !== 'string') return null;
  const m = typeof meta === 'string' ? decryptJson<Meta>(meta) : { deletedTraineeIds: [] };
  return {
    trainees: [decryptJson<Trainee>(trainee)],
    plans: typeof plan === 'string' ? [decryptJson<DietPlan>(plan)] : [],
    deletedTraineeIds: [],
    coachProfile: m.coachProfile,
    lastUpdated: toNumber(rev)
  };
}

/** Every trainee record (for login lookup); plans are not read. */
export async function readTrainees(): Promise<Trainee[]> {
  if (!redisConfig() || useMemoryStore()) return (await readStore()).trainees;
  await ensureMigrated();
  const [trainees] = await redis([['HGETALL', KEYS.trainees]]);
  return decryptHash<Trainee>(trainees);
}

/**
 * Merges `changes` (only the items a device edited) into the store by last-edit time and returns
 * the stored copy of each item sent, the tombstones and the new revision. `previousRevision` is
 * the revision just before this save, so the caller can tell whether others saved in between.
 */
export async function saveChanges(
  changes: Partial<SyncData>
): Promise<{ saved: SyncData; previousRevision: number }> {
  const inc = normalizeSyncData(changes);
  const now = Date.now();

  if (!redisConfig() || useMemoryStore()) {
    const store = await readStore();
    const merged = { ...mergeSyncData(store, inc), lastUpdated: now };
    if (useMemoryStore()) memoryStore = structuredClone(merged);
    else await putRemote(merged);
    return { saved: pickSaved(merged, inc), previousRevision: store.lastUpdated };
  }

  await ensureMigrated();
  const traineeIds = inc.trainees.map(t => t.id);
  const planIds = inc.plans.map(p => p.traineeId);
  const [rev, curTrainees, curPlans, meta] = await redis([
    ['GET', KEYS.rev],
    traineeIds.length ? ['HMGET', KEYS.trainees, ...traineeIds] : ['ECHO', ''],
    planIds.length ? ['HMGET', KEYS.plans, ...planIds] : ['ECHO', ''],
    ['GET', KEYS.meta]
  ]);
  const decryptList = <T>(vals: unknown): T[] =>
    (Array.isArray(vals) ? vals : []).filter((v): v is string => typeof v === 'string').map(v => decryptJson<T>(v));
  const m: Meta = typeof meta === 'string' ? decryptJson<Meta>(meta) : { deletedTraineeIds: [] };
  const base: SyncData = {
    trainees: decryptList<Trainee>(curTrainees),
    plans: decryptList<DietPlan>(curPlans),
    deletedTraineeIds: m.deletedTraineeIds,
    coachProfile: m.coachProfile,
    lastUpdated: toNumber(rev)
  };
  const merged = mergeSyncData(base, inc);
  const deleted = new Set(merged.deletedTraineeIds);
  const newlyDeleted = merged.deletedTraineeIds.filter(id => !base.deletedTraineeIds.includes(id));

  const cmds: Command[] = [];
  const trainees = merged.trainees.filter(t => traineeIds.includes(t.id));
  const plans = merged.plans.filter(p => planIds.includes(p.traineeId));
  if (trainees.length) cmds.push(['HSET', KEYS.trainees, ...trainees.flatMap(t => [t.id, encrypt(t)])]);
  if (plans.length) cmds.push(['HSET', KEYS.plans, ...plans.flatMap(p => [p.traineeId, encrypt(p)])]);
  if (newlyDeleted.length) {
    cmds.push(['HDEL', KEYS.trainees, ...newlyDeleted], ['HDEL', KEYS.plans, ...newlyDeleted]);
  }
  cmds.push(['SET', KEYS.meta, encrypt({ deletedTraineeIds: [...deleted], coachProfile: merged.coachProfile } satisfies Meta)]);
  cmds.push(['SET', KEYS.rev, String(now)]);
  await redis(cmds, true);

  return {
    saved: { ...merged, trainees, plans, lastUpdated: now },
    previousRevision: base.lastUpdated
  };
}

/** The stored versions of just the items that were sent. */
function pickSaved(merged: SyncData, inc: SyncData): SyncData {
  const tIds = new Set(inc.trainees.map(t => t.id));
  const pIds = new Set(inc.plans.map(p => p.traineeId));
  return {
    ...merged,
    trainees: merged.trainees.filter(t => tIds.has(t.id)),
    plans: merged.plans.filter(p => pIds.has(p.traineeId))
  };
}
