import { describe, expect, it } from 'vitest';
import { calculateCost, energyKwh, filamentLabel, pricePerGram, printTimeHours } from './costing';
import type { Filament, ProjectInput, Settings } from './types';

const pla: Filament = {
  id: 'pla', brand: 'eSun', type: 'PLA+', color: 'Black',
  spoolWeightG: 1000, spoolPrice: 800, updatedAt: '2026-12-01T00:00:00Z',
};
const petg: Filament = {
  id: 'petg', brand: 'Polymaker', type: 'PETG', color: '',
  spoolWeightG: 500, spoolPrice: 600, updatedAt: '2026-12-01T00:00:00Z',
};
const settings: Settings = {
  meralcoRateMode: 'manual', meralcoRatePerKwh: 15.551, meralcoRateLabel: 'Nov 2026', meralcoRateCheckedAt: '',
  filamentMarkupPct: 10, defaultPrinterWatts: 120, printerName: 'Test printer',
};
const project = (over: Partial<ProjectInput> = {}): ProjectInput => ({
  name: 'Test', lines: [{ filamentId: 'pla', grams: 100 }],
  printHours: 5, printMinutes: 0, printerWatts: 120, ...over,
});

describe('pricePerGram', () => {
  it('divides spool price by spool weight', () => {
    expect(pricePerGram(pla)).toBeCloseTo(0.8);
    expect(pricePerGram(petg)).toBeCloseTo(1.2);
  });
  it('returns 0 for zero, negative or NaN weight', () => {
    expect(pricePerGram({ spoolPrice: 800, spoolWeightG: 0 })).toBe(0);
    expect(pricePerGram({ spoolPrice: 800, spoolWeightG: -5 })).toBe(0);
    expect(pricePerGram({ spoolPrice: 800, spoolWeightG: Number.NaN })).toBe(0);
  });
});

describe('time and energy', () => {
  it('converts hours + minutes to decimal hours', () => {
    expect(printTimeHours(2, 30)).toBeCloseTo(2.5);
    expect(printTimeHours(0, 90)).toBeCloseTo(1.5);
  });
  it('computes kWh from watts and hours', () => {
    expect(energyKwh(120, 5)).toBeCloseTo(0.6);
    expect(energyKwh(-120, 5)).toBe(0);
  });
});

describe('filamentLabel', () => {
  it('skips blank parts', () => {
    expect(filamentLabel(pla)).toBe('eSun · PLA+ · Black');
    expect(filamentLabel(petg)).toBe('Polymaker · PETG');
  });
});

describe('calculateCost', () => {
  it('adds 10% markup to filament and Meralco electricity', () => {
    const r = calculateCost(project(), [pla], settings);
    expect(r.filamentSubtotal).toBeCloseTo(80); // 100 g × ₱0.80
    expect(r.markupAmount).toBeCloseTo(8); // 10%
    expect(r.filamentTotal).toBeCloseTo(88);
    expect(r.energyKwh).toBeCloseTo(0.6); // 120 W × 5 h
    expect(r.electricityCost).toBeCloseTo(9.3306); // 0.6 × 15.551
    expect(r.total).toBeCloseTo(97.3306);
  });

  it('does not apply markup to electricity', () => {
    const r = calculateCost(project({ lines: [] }), [pla], settings);
    expect(r.markupAmount).toBe(0);
    expect(r.total).toBeCloseTo(r.electricityCost);
  });

  it('sums multiple filament lines (multi-colour prints)', () => {
    const r = calculateCost(
      project({ lines: [{ filamentId: 'pla', grams: 100 }, { filamentId: 'petg', grams: 50 }] }),
      [pla, petg],
      settings,
    );
    expect(r.totalGrams).toBe(150);
    expect(r.filamentSubtotal).toBeCloseTo(80 + 60);
    expect(r.markupAmount).toBeCloseTo(14);
  });

  it('respects a custom markup percentage', () => {
    const r = calculateCost(project(), [pla], { ...settings, filamentMarkupPct: 25 });
    expect(r.markupAmount).toBeCloseTo(20);
  });

  it('skips lines whose filament was deleted', () => {
    const r = calculateCost(project({ lines: [{ filamentId: 'gone', grams: 100 }] }), [pla], settings);
    expect(r.lines).toHaveLength(0);
    expect(r.filamentSubtotal).toBe(0);
  });

  it('treats negative or NaN inputs as zero', () => {
    const r = calculateCost(
      project({ lines: [{ filamentId: 'pla', grams: -10 }], printHours: Number.NaN, printMinutes: -5 }),
      [pla],
      { ...settings, meralcoRatePerKwh: -1, filamentMarkupPct: Number.NaN },
    );
    expect(r.total).toBe(0);
  });
});
