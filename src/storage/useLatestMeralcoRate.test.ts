import { describe, expect, it } from 'vitest';
import { pickNewest } from './useLatestMeralcoRate';

const file = (checkedAt: string, ratePerKwh: number) => ({ ratePerKwh, label: '', sourceUrl: '', checkedAt });

describe('pickNewest', () => {
  it('prefers the most recently checked copy, whatever its source', () => {
    const online = { data: file('2026-12-20T00:00:00Z', 15.2), source: 'online' as const };
    const builtIn = { data: file('2026-12-05T00:00:00Z', 15.5), source: 'built-in' as const };
    expect(pickNewest([online, builtIn])).toBe(online);
    expect(pickNewest([builtIn])).toBe(builtIn);
    expect(pickNewest([])).toBeNull();
  });
});
