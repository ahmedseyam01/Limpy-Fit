import type { ServerResponse } from 'http';
import type { ProgressLog } from '../src/types/nutrition.js';
import type { SyncData } from '../shared/sync.js';

import { getSession, readJsonBody, sendError, sendJson, type ApiRequest } from './_lib/http.js';
import { readRevision, readStore, readTraineeScope, saveChanges } from './_lib/store.js';

const MAX_PROGRESS_LOGS = 1000;

function isValidLog(log: unknown): log is ProgressLog {
  const l = log as ProgressLog;
  return !!l && typeof l.id === 'string' && typeof l.date === 'string' && Number.isFinite(l.weight);
}

/**
 * GET  /api/sync[?since=<revision>] → { unchanged: true, lastUpdated } when nothing changed since
 *        that revision, otherwise the data (coach: everything, trainee: own data only).
 * POST /api/sync { data, baseRevision } (coach) → only the edited items; returns their stored
 *        copies, or everything when someone else saved after `baseRevision`.
 *      { progress: { weight, progressLogs, updatedAt } } (trainee) → their own record.
 * Requires `Authorization: Bearer <token>` from /api/auth.
 */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  const session = getSession(req);
  if (!session) return sendJson(res, 401, { error: 'unauthorized' });

  try {
    if (req.method === 'GET') {
      const since = Number(new URL(req.url || '', 'http://x').searchParams.get('since'));
      if (since) {
        const rev = await readRevision();
        if (rev === since) return sendJson(res, 200, { unchanged: true, lastUpdated: rev });
      }
      if (session.role === 'admin') return sendJson(res, 200, { data: await readStore() }, req);
      const scoped = await readTraineeScope(session.traineeId);
      return scoped ? sendJson(res, 200, { data: scoped }, req) : sendJson(res, 401, { error: 'account_removed' });
    }

    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });

    const body = await readJsonBody<{ data?: Partial<SyncData>; baseRevision?: number; progress?: Record<string, unknown> }>(req);

    if (session.role === 'admin') {
      if (!body.data || typeof body.data !== 'object') return sendJson(res, 400, { error: 'Missing data' });
      const { saved, previousRevision } = await saveChanges(body.data);
      // Someone else saved in between: send everything so this device doesn't miss their edits.
      if (Number(body.baseRevision) !== previousRevision) {
        return sendJson(res, 200, { data: await readStore() }, req);
      }
      return sendJson(res, 200, { data: saved, partial: true });
    }

    // Trainee: only weight and progress logs of their own record can change.
    const scope = await readTraineeScope(session.traineeId);
    if (!scope) return sendJson(res, 401, { error: 'account_removed' });

    const { weight, progressLogs, updatedAt } = body.progress ?? {};
    if (!Number.isFinite(weight) || !Array.isArray(progressLogs) || !progressLogs.every(isValidLog)) {
      return sendJson(res, 400, { error: 'Invalid progress update' });
    }

    const updated = {
      ...scope.trainees[0],
      weight: weight as number,
      progressLogs: progressLogs.slice(0, MAX_PROGRESS_LOGS),
      // Keep the device's edit time (like coach edits) so a quick later edit is never treated as older.
      updatedAt: Number(updatedAt) || Date.now()
    };
    const { saved } = await saveChanges({ trainees: [updated] });
    return sendJson(res, 200, { data: { ...scope, trainees: saved.trainees, lastUpdated: saved.lastUpdated } });
  } catch (err) {
    sendError(res, err);
  }
}
