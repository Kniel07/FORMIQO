import type { Settings } from '../domain/types';
import type { RateCheck } from '../storage/useLatestMeralcoRate';
import { daysSince, STALE_AFTER_DAYS } from '../domain/meralcoRate';
import { formatPeso } from '../domain/format';

/** One-line description of where the electricity rate came from and how fresh it is. */
export function rateStatusText(settings: Settings, check: RateCheck): { text: string; tone: 'ok' | 'warn' | 'muted' } {
  if (settings.meralcoRateMode === 'manual') return { text: 'Manual rate', tone: 'muted' };
  if (check.state === 'checking') return { text: 'Checking latest Meralco rate…', tone: 'muted' };
  if (check.state === 'error') {
    return { text: 'Could not check online. Using the last saved rate.', tone: 'warn' };
  }
  const age = daysSince(check.data.checkedAt);
  if (age > STALE_AFTER_DAYS) {
    return { text: `Auto-update hasn't confirmed the rate in ${age} days. Please verify it.`, tone: 'warn' };
  }
  const when = new Date(check.data.checkedAt).toLocaleDateString('en-PH');
  return check.source === 'online'
    ? { text: `Auto-updated · checked ${when}`, tone: 'ok' }
    : { text: `Built-in rate · checked ${when}`, tone: 'ok' };
}

export function RateChip({ settings, check }: { settings: Settings; check: RateCheck }) {
  const status = rateStatusText(settings, check);
  return (
    <p className={`rate-chip ${status.tone}`} title={status.text}>
      <span>Meralco {formatPeso(settings.meralcoRatePerKwh)}/kWh · {settings.meralcoRateLabel || 'set month'}</span>
      <small>{status.text}</small>
    </p>
  );
}
