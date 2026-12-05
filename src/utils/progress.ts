import type { Goal, ProgressLog } from '../types/nutrition';

/** Weight logs oldest → newest (ids are `p-<timestamp>`, so they break same-day ties). */
export function sortLogsByDate(logs: ProgressLog[] = []): ProgressLog[] {
  return [...logs].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export const formatKg = (n: number) => `${Math.round(n * 10) / 10}`;

export const formatSignedKg = (n: number) => `${n > 0 ? '+' : ''}${formatKg(n)}`;

/**
 * Whether a weight change goes the way the goal wants:
 * true = good, false = wrong direction, null = no change or the goal has no direction (recomp / maintenance).
 */
export function isGoodWeightChange(change: number, goal: Goal): boolean | null {
  if (change === 0) return null;
  if (goal === 'fat_loss' || goal === 'extreme_cut') return change < 0;
  if (goal === 'muscle_gain') return change > 0;
  return null;
}
