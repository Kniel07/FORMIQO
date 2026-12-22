import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module without type declarations
import { extractAnyRate, extractGlanceRate, extractRate, findAdvisoryLinks, formatLabel, htmlToText, nearestYear } from './meralco-parser.mjs';

const ADVISORY = `<html><body><nav>Rates</nav><article>
<h1>Meralco rates up this November</h1>
<p>Meralco announced an upward adjustment of P0.4895 per kWh in the overall rate for a typical household this November 2026,
bringing it to P15.5510 per kWh from P15.0615 per kWh in October.</p>
<p>For residential customers consuming 200 kWh, this translates to an increase of around P98.</p>
</article></body></html>`;

describe('extractRate', () => {
  it('reads the new overall rate and month from an advisory', () => {
    const r = extractRate(htmlToText(ADVISORY));
    expect(r).toEqual({ ratePerKwh: 15.551, month: 'November', year: 2026 });
    expect(formatLabel(r)).toBe('Nov 2026');
  });

  it('accepts the ₱ sign and "/kWh"', () => {
    const r = extractRate('The overall rate for a typical household is now ₱14.9876/kWh for December.');
    expect(r?.ratePerKwh).toBeCloseTo(14.9876);
    expect(r?.month).toBe('December');
  });

  it('ignores per-kWh amounts outside typical-household sentences', () => {
    expect(extractRate('Generation charge rose by P0.30 per kWh.')).toBeNull();
  });

  it('ignores implausible values', () => {
    expect(extractRate('The overall rate for a typical household moved by P0.4895 per kWh.')).toBeNull();
  });
});

describe('formatLabel', () => {
  it('uses the current year when the text has none', () => {
    expect(formatLabel({ month: 'March', year: null }, new Date('2027-03-10'))).toBe('Mar 2027');
  });
});

describe('findAdvisoryLinks', () => {
  it('returns absolute rate-related article links only', () => {
    const html = '<a href="/news/meralco-rates-november">x</a><a href="/about">y</a><a href="/rates.pdf">z</a>';
    expect(findAdvisoryLinks(html, 'https://company.meralco.com.ph/news')).toEqual([
      'https://company.meralco.com.ph/news/meralco-rates-november',
    ]);
  });
});

describe('extractRate old-rate handling', () => {
  it('skips the previous rate introduced by "from"', () => {
    const r = extractRate('The overall rate for a typical household went down from P15.5510 per kWh to P15.2899 per kWh in December.');
    expect(r?.ratePerKwh).toBeCloseTo(15.2899);
  });
});

// Verbatim text from company.meralco.com.ph/news-and-advisories (seen in the Action log, 22 Dec 2026).
const GLANCE =
  'Corporate News October 13, 2026 Higher Residential Rates this October 2026 Rates At A Glance December Residential Rate ' +
  '15.59 pesos per kilowatt-hour ₱ 15.59 15.59 /kWh Unfavorable change. Increase: ₱0.0393/kWh increase vs. previous month, ' +
  'leading to a higher overall rate for a typical household this December 2026 Generation Charge Increase 0.8594 peso ' +
  'increase per kilowatt-hour ₱ 0.86 0.86 /kWh Unfavorable change.';

describe('extractGlanceRate (Meralco "Rates At A Glance")', () => {
  it('reads the residential rate, month and year from the live page text', () => {
    const r = extractGlanceRate(GLANCE, new Date('2026-12-22'));
    expect(r).toEqual({ ratePerKwh: 15.59, month: 'December', year: 2026 });
    expect(formatLabel(r)).toBe('Dec 2026');
  });

  it('is what extractAnyRate picks for that page (not the 0.0393 or 0.86 changes)', () => {
    expect(extractAnyRate(GLANCE, new Date('2026-12-22'))?.ratePerKwh).toBe(15.59);
  });

  it('falls back to the advisory sentence format', () => {
    expect(extractAnyRate('The overall rate for a typical household is now ₱14.9876/kWh for December.')?.ratePerKwh).toBeCloseTo(14.9876);
  });

  it('infers the year across the December/January turnover', () => {
    expect(nearestYear('January', new Date('2026-12-28'))).toBe(2027);
    expect(nearestYear('December', new Date('2027-01-05'))).toBe(2026);
    expect(extractGlanceRate('January Residential Rate 15.10 pesos per kilowatt-hour', new Date('2026-12-28'))?.year).toBe(2027);
  });
});
