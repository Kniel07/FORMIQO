import type { MeralcoRateFile } from './types';

/** Same plausibility window as the update script; protects against a bad scrape reaching quotes. */
const RATE_MIN = 5;
const RATE_MAX = 40;

export function parseRateFile(v: unknown): MeralcoRateFile | null {
  if (typeof v !== 'object' || v === null) return null;
  const r = v as Record<string, unknown>;
  if (typeof r.ratePerKwh !== 'number' || !(r.ratePerKwh >= RATE_MIN && r.ratePerKwh <= RATE_MAX)) return null;
  if (typeof r.checkedAt !== 'string' || Number.isNaN(Date.parse(r.checkedAt))) return null;
  return {
    ratePerKwh: r.ratePerKwh,
    label: typeof r.label === 'string' ? r.label : '',
    sourceUrl: typeof r.sourceUrl === 'string' && /^https:\/\//.test(r.sourceUrl) ? r.sourceUrl : '',
    checkedAt: r.checkedAt,
  };
}

/** Days since the rate was last confirmed; used to warn when the auto-update has stalled. */
export function daysSince(iso: string, now: Date = new Date()): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? Infinity : Math.floor((now.getTime() - t) / 86_400_000);
}

/** Meralco publishes monthly, and the checker runs daily: older than this means something is wrong. */
export const STALE_AFTER_DAYS = 35;
