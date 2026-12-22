import type { CostBreakdown, Filament, PriceScenario, ProjectInput, Settings } from './types';

/** Highest margin allowed; at 100% the price would be infinite. */
export const MAX_MARGIN_PCT = 95;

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
 *   waste allowance   = filament subtotal × waste %   (failed prints, purge, spool ends)
 *   electricity       = (watts / 1000) × print hours × Meralco PHP/kWh
 *   printing cost     = filament subtotal + waste allowance + electricity
 *   total (production)= printing cost + machine allowance + labor + packaging
 *   suggested price   = total ÷ (1 − target margin)
 *   estimated profit  = suggested price − total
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
  const wastePct = safeNonNegative(input.wastePct);
  const wasteAmount = filamentSubtotal * (wastePct / 100);
  const filamentTotal = filamentSubtotal + wasteAmount;

  const printHoursDecimal = printTimeHours(input.printHours, input.printMinutes);
  const printerWatts = safeNonNegative(input.printerWatts);
  const kwh = energyKwh(printerWatts, printHoursDecimal);
  const ratePerKwh = safeNonNegative(settings.meralcoRatePerKwh);
  const electricityCost = kwh * ratePerKwh;

  const machineAllowance = safeNonNegative(input.machineAllowance);
  const labor = safeNonNegative(input.labor);
  const packaging = safeNonNegative(input.packaging);
  const printingCost = filamentTotal + electricityCost;
  const total = printingCost + machineAllowance + labor + packaging;

  const targetMarginPct = clampMargin(input.targetMarginPct);
  const suggestedPrice = priceForMargin(total, targetMarginPct);

  return {
    lines,
    totalGrams,
    filamentSubtotal,
    wastePct,
    wasteAmount,
    filamentTotal,
    printHoursDecimal,
    printerWatts,
    energyKwh: kwh,
    ratePerKwh,
    electricityCost,
    printingCost,
    machineAllowance,
    labor,
    packaging,
    total,
    targetMarginPct,
    suggestedPrice,
    estimatedProfit: suggestedPrice - total,
  };
}

export function clampMargin(pct: number): number {
  return Math.min(safeNonNegative(pct), MAX_MARGIN_PCT);
}

/** Selling price whose profit is `marginPct` of the price: cost ÷ (1 − margin). */
export function priceForMargin(cost: number, marginPct: number): number {
  return safeNonNegative(cost) / (1 - clampMargin(marginPct) / 100);
}

/** Profit and margin at a given selling price. Margin is 0 when the price is 0. */
export function profitAt(price: number, cost: number): PriceScenario {
  const p = safeNonNegative(price);
  const profit = p - safeNonNegative(cost);
  return { price: p, profit, marginPct: p > 0 ? (profit / p) * 100 : 0 };
}

/** Margins shown in the scenarios table. */
export const SCENARIO_MARGINS = [15, 30, 40, 50, 60] as const;

/**
 * Round selling prices around the cost: for each scenario margin, the price is rounded
 * up to the next ₱10 (so the real margin is never below the label), then profit and the
 * actual margin are shown. Duplicate prices are dropped.
 */
export function priceScenarios(cost: number, margins: readonly number[] = SCENARIO_MARGINS): PriceScenario[] {
  if (safeNonNegative(cost) === 0) return [];
  const prices = margins.map((m) => Math.ceil(priceForMargin(cost, m) / 10) * 10);
  return [...new Set(prices)].map((price) => profitAt(price, cost));
}
