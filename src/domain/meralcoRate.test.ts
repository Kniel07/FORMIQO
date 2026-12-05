import { describe, expect, it } from 'vitest';
import { daysSince, parseRateFile } from './meralcoRate';

describe('parseRateFile', () => {
  const ok = { ratePerKwh: 15.551, label: 'Nov 2026', sourceUrl: 'https://company.meralco.com.ph/x', checkedAt: '2026-12-05T00:00:00Z' };
  it('accepts a valid file', () => {
    expect(parseRateFile(ok)).toEqual(ok);
  });
  it('rejects implausible rates and bad dates', () => {
    expect(parseRateFile({ ...ok, ratePerKwh: 0.49 })).toBeNull();
    expect(parseRateFile({ ...ok, ratePerKwh: '15' })).toBeNull();
    expect(parseRateFile({ ...ok, checkedAt: 'soon' })).toBeNull();
    expect(parseRateFile(null)).toBeNull();
  });
  it('drops non-https source links', () => {
    expect(parseRateFile({ ...ok, sourceUrl: 'javascript:alert(1)' })?.sourceUrl).toBe('');
  });
});

describe('daysSince', () => {
  it('counts whole days', () => {
    expect(daysSince('2026-12-01T00:00:00Z', new Date('2026-12-05T12:00:00Z'))).toBe(4);
    expect(daysSince('bad')).toBe(Infinity);
  });
});
