import { describe, expect, it } from 'vitest';
import { isFilament, parseBackup, parseSettings } from './storage';
import { DEFAULT_SETTINGS } from '../domain/defaults';

describe('parseSettings', () => {
  it('falls back to defaults for missing or wrong-typed fields', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ meralcoRatePerKwh: '12', defaultWastePct: 15 })).toEqual({
      ...DEFAULT_SETTINGS,
      defaultWastePct: 15,
    });
  });
});

describe('isFilament', () => {
  it('rejects incomplete records', () => {
    expect(isFilament({ id: 'x', brand: 'b' })).toBe(false);
  });
});

describe('parseBackup', () => {
  it('rejects non-JSON and foreign files', () => {
    expect(() => parseBackup('nope')).toThrow(/valid JSON/);
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a Formiqo backup/);
  });
  it('keeps only valid records', () => {
    const b = parseBackup(
      JSON.stringify({
        app: 'formiqo',
        version: 1,
        filaments: [
          { id: '1', brand: 'A', type: 'PLA', color: '', spoolWeightG: 1000, spoolPrice: 700, updatedAt: 'x' },
          { id: 'bad' },
        ],
        settings: { meralcoRatePerKwh: 14 },
        projects: [],
      }),
    );
    expect(b.filaments).toHaveLength(1);
    expect(b.settings.meralcoRatePerKwh).toBe(14);
  });
});

describe('legacy field migration', () => {
  it('reads the old filamentMarkupPct as the waste allowance', () => {
    expect(parseSettings({ filamentMarkupPct: 12 }).defaultWastePct).toBe(12);
    expect(parseSettings({ filamentMarkupPct: 12, defaultWastePct: 15 }).defaultWastePct).toBe(15);
  });
});
