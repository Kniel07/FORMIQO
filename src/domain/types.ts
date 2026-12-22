/** A filament spool in the user's price list. Prices are in PHP. */
export interface Filament {
  id: string;
  brand: string;
  /** Material type, e.g. PLA, PETG, ABS. */
  type: string;
  color: string;
  /** Net filament weight of the spool in grams (e.g. 1000 for a 1 kg spool). */
  spoolWeightG: number;
  /** Current purchase price of one spool in PHP. */
  spoolPrice: number;
  /** ISO timestamp of the last price edit. */
  updatedAt: string;
}

export type RateMode = 'auto' | 'manual';

export interface Settings {
  /** 'auto' follows the published meralco-rate.json; 'manual' uses the typed-in rate. */
  meralcoRateMode: RateMode;
  /** Meralco all-in residential rate in PHP per kWh. */
  meralcoRatePerKwh: number;
  /** Free-text label for which billing month the rate applies to. */
  meralcoRateLabel: string;
  /** When the auto-updated rate was last confirmed against Meralco (ISO), or '' if never. */
  meralcoRateCheckedAt: string;
  /**
   * Default waste & failed-print allowance, in percent of filament cost: covers failed prints,
   * nozzle priming/purge and unusable spool ends. A cost, not profit.
   */
  defaultWastePct: number;
  /** Average power draw of the printer in watts while printing. */
  defaultPrinterWatts: number;
  /** Printer model, shown next to the power input. */
  printerName: string;
  /** Per-print defaults for new projects (PHP), and the target profit margin in percent. */
  defaultMachineAllowance: number;
  defaultLabor: number;
  defaultPackaging: number;
  defaultTargetMarginPct: number;
}

/** Shape of public/meralco-rate.json, written by scripts/update-meralco-rate.mjs. */
export interface MeralcoRateFile {
  ratePerKwh: number;
  label: string;
  sourceUrl: string;
  checkedAt: string;
}

export interface FilamentLine {
  filamentId: string;
  grams: number;
}

export interface ProjectInput {
  name: string;
  lines: FilamentLine[];
  printHours: number;
  printMinutes: number;
  printerWatts: number;
  /** Waste & failed-print allowance for this print, in percent of filament cost. */
  wastePct: number;
  /** Machine depreciation & maintenance allowance for this print (PHP). */
  machineAllowance: number;
  /** Labor / handling (PHP). */
  labor: number;
  /** Packaging (PHP). */
  packaging: number;
  /** Profit as a share of the selling price, in percent (0 to 95). */
  targetMarginPct: number;
}

export interface LineCost {
  filamentId: string;
  label: string;
  grams: number;
  pricePerGram: number;
  cost: number;
}

export interface CostBreakdown {
  lines: LineCost[];
  totalGrams: number;
  filamentSubtotal: number;
  wastePct: number;
  wasteAmount: number;
  filamentTotal: number;
  printHoursDecimal: number;
  printerWatts: number;
  energyKwh: number;
  ratePerKwh: number;
  electricityCost: number;
  /** Printing cost only: filament total + electricity (excludes labor, machine, packaging, profit). */
  printingCost: number;
  machineAllowance: number;
  labor: number;
  packaging: number;
  /** Total production cost: filament total + electricity + machine + labor + packaging. */
  total: number;
  targetMarginPct: number;
  /** Price that leaves the target margin: total ÷ (1 − margin). */
  suggestedPrice: number;
  estimatedProfit: number;
}

export interface PriceScenario {
  price: number;
  profit: number;
  /** Profit ÷ price, in percent. */
  marginPct: number;
}

/** A saved costing. The breakdown is a snapshot, so later price edits do not change history. */
export interface SavedProject {
  id: string;
  createdAt: string;
  name: string;
  meralcoRateLabel: string;
  breakdown: CostBreakdown;
}
