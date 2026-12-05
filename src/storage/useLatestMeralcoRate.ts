import { useCallback, useEffect, useState } from 'react';
import type { MeralcoRateFile } from '../domain/types';
import { parseRateFile } from '../domain/meralcoRate';

export type RateCheck =
  | { state: 'checking' }
  | { state: 'ok'; data: MeralcoRateFile }
  | { state: 'error'; message: string };

const RATE_URL = `${import.meta.env.BASE_URL}meralco-rate.json`;
const RECHECK_MS = 6 * 60 * 60 * 1000;

/**
 * Loads the published Meralco rate (kept current by the scheduled GitHub Action)
 * on open, every 6 hours, and whenever the tab becomes visible again.
 */
export function useLatestMeralcoRate(): { check: RateCheck; refresh: () => void } {
  const [check, setCheck] = useState<RateCheck>({ state: 'checking' });

  const refresh = useCallback(async () => {
    setCheck({ state: 'checking' });
    try {
      const res = await fetch(`${RATE_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = parseRateFile(await res.json());
      if (!data) throw new Error('rate file is invalid');
      setCheck({ state: 'ok', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[formiqo] Meralco rate check failed:', message);
      setCheck({ state: 'error', message });
    }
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
