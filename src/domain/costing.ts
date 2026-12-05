import type { CostBreakdown, Filament, ProjectInput, Settings } from './types';

/** Clamp to a finite, non-negative number; anything invalid becomes 0. */
export function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function filamentLabel(f: Pick<Filament, 'brand' | 'type' | 'color'>): string {
  return [f.brand, f.type, f.color].filter((s) => s.trim() !== '').join(' · ');
}

/** PHP per gram for a spool. Returns 0 when the spool weight is not positive. */
export function pricePerGram(f: Pick<Filament, 'spoolPrice' | 'spoolWeightG'>): number {
  const weight = safeNonNegative(f.spoolWeightG);
  if (weight === 0) return 0;
  return safeNonNegative(f.spoolPrice) / weight;
}

export function printTimeHours(hours: number, minutes: number): number {
  return safeNonNegative(hours) + safeNonNegative(minutes) / 60;
}

/** kWh = (watts / 1000) × hours */
export function energyKwh(watts: number, hours: number): number {
  return (safeNonNegative(watts) / 1000) * safeNonNegative(hours);
}

/**
 * Full project costing.
 *
 *   filament subtotal = Σ grams × (spool price / spool weight)
 *   markup            = filament subtotal × markup %
 *   electricity       = (watts / 1000) × print hours × Meralco PHP/kWh
 *   total             = filament subtotal + markup + electricity
 *
 * Values are kept at full precision; round only for display.
 * Lines whose filament no longer exists are skipped.
 */
export function calculateCost(
  input: ProjectInput,
  filaments: readonly Filament[],
  settings: Settings,
): CostBreakdown {
  const byId = new Map(filaments.map((f) => [f.id, f]));

  const lines = input.lines.flatMap((line) => {
    const filament = byId.get(line.filamentId);
    if (!filament) return [];
    const grams = safeNonNegative(line.grams);
    const ppg = pricePerGram(filament);
    return [
      {
        filamentId: filament.id,
        label: filamentLabel(filament),
        grams,
        pricePerGram: ppg,
        cost: grams * ppg,
      },
    ];
  });

  const totalGrams = lines.reduce((sum, l) => sum + l.grams, 0);
  const filamentSubtotal = lines.reduce((sum, l) => sum + l.cost, 0);
  const markupPct = safeNonNegative(settings.filamentMarkupPct);
  const markupAmount = filamentSubtotal * (markupPct / 100);
  const filamentTotal = filamentSubtotal + markupAmount;

  const printHoursDecimal = printTimeHours(input.printHours, input.printMinutes);
  const printerWatts = safeNonNegative(input.printerWatts);
  const kwh = energyKwh(printerWatts, printHoursDecimal);
  const ratePerKwh = safeNonNegative(settings.meralcoRatePerKwh);
  const electricityCost = kwh * ratePerKwh;

  return {
    lines,
    totalGrams,
    filamentSubtotal,
    markupPct,
    markupAmount,
    filamentTotal,
    printHoursDecimal,
    printerWatts,
    energyKwh: kwh,
    ratePerKwh,
    electricityCost,
    total: filamentTotal + electricityCost,
  };
}
