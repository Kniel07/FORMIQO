import { describe, expect, it } from 'vitest';
import {
  calculateCost, energyKwh, filamentLabel, priceForMargin, pricePerGram, priceScenarios, printTimeHours, profitAt,
} from './costing';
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
  defaultWastePct: 10, defaultPrinterWatts: 120, printerName: 'Test printer',
  defaultMachineAllowance: 10, defaultLabor: 20, defaultPackaging: 10, defaultTargetMarginPct: 40,
};
const project = (over: Partial<ProjectInput> = {}): ProjectInput => ({
  name: 'Test', lines: [{ filamentId: 'pla', grams: 100 }],
  printHours: 5, printMinutes: 0, printerWatts: 120, wastePct: 10,
  machineAllowance: 0, labor: 0, packaging: 0, targetMarginPct: 0, ...over,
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
  it('adds a 10% waste allowance to filament and Meralco electricity', () => {
    const r = calculateCost(project(), [pla], settings);
    expect(r.filamentSubtotal).toBeCloseTo(80); // 100 g × ₱0.80
    expect(r.wasteAmount).toBeCloseTo(8); // 10%
    expect(r.filamentTotal).toBeCloseTo(88);
    expect(r.energyKwh).toBeCloseTo(0.6); // 120 W × 5 h
    expect(r.electricityCost).toBeCloseTo(9.3306); // 0.6 × 15.551
    expect(r.total).toBeCloseTo(97.3306);
  });

  it('does not apply the waste allowance to electricity', () => {
    const r = calculateCost(project({ lines: [] }), [pla], settings);
    expect(r.wasteAmount).toBe(0);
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
    expect(r.wasteAmount).toBeCloseTo(14);
  });

  it('uses the per-project waste percentage', () => {
    const r = calculateCost(project({ wastePct: 25 }), [pla], settings);
    expect(r.wasteAmount).toBeCloseTo(20);
  });

  it('skips lines whose filament was deleted', () => {
    const r = calculateCost(project({ lines: [{ filamentId: 'gone', grams: 100 }] }), [pla], settings);
    expect(r.lines).toHaveLength(0);
    expect(r.filamentSubtotal).toBe(0);
  });

  it('treats negative or NaN inputs as zero', () => {
    const r = calculateCost(
      project({ lines: [{ filamentId: 'pla', grams: -10 }], printHours: Number.NaN, printMinutes: -5, wastePct: Number.NaN }),
      [pla],
      { ...settings, meralcoRatePerKwh: -1 },
    );
    expect(r.total).toBe(0);
  });
});

describe('profit pricing (Dr. Doom reference: 60 g PLA+ at ₱0.85/g, 6 h)', () => {
  const plaPlus: Filament = { ...pla, id: 'pp', spoolPrice: 850, spoolWeightG: 1000 };
  // Rate chosen so 6 h matches the reference electricity of ₱11.03 at 120 W (0.72 kWh).
  const ref = { ...settings, meralcoRatePerKwh: 11.03 / 0.72 };
  const input = project({
    lines: [{ filamentId: 'pp', grams: 60 }], printHours: 6, printerWatts: 120, wastePct: 0,
    machineAllowance: 10, labor: 20, packaging: 10, targetMarginPct: 40,
  });

  it('separates printing cost from full production cost', () => {
    const r = calculateCost(input, [plaPlus], ref);
    expect(r.filamentTotal).toBeCloseTo(51);
    expect(r.electricityCost).toBeCloseTo(11.03);
    expect(r.printingCost).toBeCloseTo(62.03);
    expect(r.total).toBeCloseTo(102.03);
  });

  it('suggests price = cost ÷ (1 − margin)', () => {
    const r = calculateCost(input, [plaPlus], ref);
    expect(r.suggestedPrice).toBeCloseTo(170.05);
    expect(r.estimatedProfit).toBeCloseTo(68.02);
  });

  it('matches the reference scenario table', () => {
    const cost = 102.03;
    expect(profitAt(120, cost).profit).toBeCloseTo(17.97);
    expect(profitAt(120, cost).marginPct).toBeCloseTo(14.98, 1);
    expect(profitAt(150, cost).marginPct).toBeCloseTo(31.98, 1);
    expect(profitAt(180, cost).marginPct).toBeCloseTo(43.32, 1);
    expect(profitAt(200, cost).marginPct).toBeCloseTo(48.99, 1);
    expect(profitAt(250, cost).marginPct).toBeCloseTo(59.19, 1);
  });

  it('builds round-number scenarios whose margin is at least the label', () => {
    const rows = priceScenarios(102.03);
    expect(rows.map((r) => r.price)).toEqual([130, 150, 180, 210, 260]);
    rows.forEach((r, i) => expect(r.marginPct).toBeGreaterThanOrEqual([15, 30, 40, 50, 60][i]!));
    expect(priceScenarios(0)).toEqual([]);
  });

  it('caps margin at 95% so the price stays finite', () => {
    expect(priceForMargin(100, 100)).toBeCloseTo(2000);
    expect(priceForMargin(100, -10)).toBeCloseTo(100);
  });
});

describe('waste allowance on the Dr. Doom reference', () => {
  it('adds 10% of filament cost: ₱51.00 → ₱56.10', () => {
    const plaPlus: Filament = { ...pla, id: 'pp', spoolPrice: 850, spoolWeightG: 1000 };
    const r = calculateCost(project({ lines: [{ filamentId: 'pp', grams: 60 }], wastePct: 10 }), [plaPlus], settings);
    expect(r.wasteAmount).toBeCloseTo(5.1);
    expect(r.filamentTotal).toBeCloseTo(56.1);
  });
});
