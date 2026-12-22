import { useCallback, useEffect, useState } from 'react';
import type { MeralcoRateFile } from '../domain/types';
import { parseRateFile } from '../domain/meralcoRate';

export type RateSource = 'online' | 'built-in';

export type RateCheck =
  | { state: 'checking' }
  | { state: 'ok'; data: MeralcoRateFile; source: RateSource }
  | { state: 'error'; message: string };

/** Copy shipped with the app (always available, refreshed whenever the app is rebuilt). */
const BUNDLED_URL = `${import.meta.env.BASE_URL}meralco-rate.json`;
/**
 * Optional online copy, kept current by the daily GitHub Action (e.g. the GitHub Pages URL).
 * Set at build time with VITE_RATE_URL. Lets the Android app get new rates without reinstalling.
 */
const REMOTE_URL: string = import.meta.env.VITE_RATE_URL ?? '';
const RECHECK_MS = 6 * 60 * 60 * 1000;

async function fetchRate(url: string): Promise<MeralcoRateFile> {
  const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = parseRateFile(await res.json());
  if (!data) throw new Error('rate file is invalid');
  return data;
}

/** Of the copies that loaded, the one most recently confirmed against Meralco. */
export function pickNewest(
  candidates: { data: MeralcoRateFile; source: RateSource }[],
): { data: MeralcoRateFile; source: RateSource } | null {
  return candidates.reduce<{ data: MeralcoRateFile; source: RateSource } | null>(
    (best, c) => (!best || Date.parse(c.data.checkedAt) > Date.parse(best.data.checkedAt) ? c : best),
    null,
  );
}

/**
 * Loads the Meralco rate on open, every 6 hours, and whenever the app comes back to the foreground.
 */
export function useLatestMeralcoRate(): { check: RateCheck; refresh: () => void } {
  const [check, setCheck] = useState<RateCheck>({ state: 'checking' });

  const refresh = useCallback(async () => {
    setCheck({ state: 'checking' });
    const sources: { url: string; source: RateSource }[] = [
      ...(REMOTE_URL ? [{ url: REMOTE_URL, source: 'online' as const }] : []),
      { url: BUNDLED_URL, source: 'built-in' as const },
    ];
    const results = await Promise.allSettled(sources.map((s) => fetchRate(s.url)));
    const loaded = results.flatMap((r, i) => (r.status === 'fulfilled' ? [{ data: r.value, source: sources[i]!.source }] : []));
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.warn(`[formiqo] Rate check (${sources[i]!.source}) failed:`, r.reason);
    });
    const best = pickNewest(loaded);
    setCheck(best ? { state: 'ok', ...best } : { state: 'error', message: 'No rate source could be loaded' });
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), RECHECK_MS);
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  return { check, refresh: () => void refresh() };
}
