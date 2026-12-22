import type { Filament, ProjectInput, Settings } from './types';

/**
 * Bambu Lab's published average draw for the A1 printing PLA at 220 V (idle ≈ 5 W).
 * Heat-up peaks are higher; independent tests range ~80–120 W.
 */
export const BAMBU_A1_AVG_WATTS = 95;

/**
 * Meralco's published all-in rate for a typical residential customer,
 * November 2026 billing (₱15.5510/kWh). Meralco changes this monthly;
 * update it in Settings when the new advisory comes out.
 */
export const DEFAULT_SETTINGS: Settings = {
  meralcoRateMode: 'auto',
  meralcoRatePerKwh: 15.551,
  meralcoRateLabel: 'Nov 2026',
  meralcoRateCheckedAt: '',
  defaultWastePct: 10,
  defaultPrinterWatts: BAMBU_A1_AVG_WATTS,
  printerName: 'Bambu Lab A1',
  defaultMachineAllowance: 10,
  defaultLabor: 20,
  defaultPackaging: 10,
  defaultTargetMarginPct: 40,
};

export const FILAMENT_TYPES = [
  'PLA',
  'PLA+',
  'PLA Silk',
  'PLA Matte',
  'PETG',
  'ABS',
  'ASA',
  'TPU',
  'Nylon (PA)',
  'PC',
  'PLA-CF',
  'PETG-CF',
  'Resin',
  'Other',
] as const;

/** Starter list so the calculator is usable on first open. Prices are placeholders to edit. */
export function seedFilaments(now: string): Filament[] {
  return [
    { id: 'seed-1', brand: 'Generic', type: 'PLA', color: 'Black', spoolWeightG: 1000, spoolPrice: 650, updatedAt: now },
    { id: 'seed-2', brand: 'Generic', type: 'PETG', color: 'White', spoolWeightG: 1000, spoolPrice: 750, updatedAt: now },
  ];
}

export function emptyProject(settings: Settings, firstFilamentId?: string): ProjectInput {
  return {
    name: '',
    lines: [{ filamentId: firstFilamentId ?? '', grams: 0 }],
    printHours: 0,
    printMinutes: 0,
    printerWatts: settings.defaultPrinterWatts,
    wastePct: settings.defaultWastePct,
    machineAllowance: settings.defaultMachineAllowance,
    labor: settings.defaultLabor,
    packaging: settings.defaultPackaging,
    targetMarginPct: settings.defaultTargetMarginPct,
  };
}
