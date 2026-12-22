import type { Filament, SavedProject, Settings } from '../domain/types';
import { DEFAULT_SETTINGS } from '../domain/defaults';

/** Versioned keys so a future schema change can migrate instead of crash. */
export const STORAGE_KEYS = {
  filaments: 'formiqo:v1:filaments',
  settings: 'formiqo:v1:settings',
  projects: 'formiqo:v1:projects',
} as const;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';

export function isFilament(v: unknown): v is Filament {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.brand) &&
    isStr(v.type) &&
    isStr(v.color) &&
    isNum(v.spoolWeightG) &&
    isNum(v.spoolPrice) &&
    isStr(v.updatedAt)
  );
}

export function parseSettings(v: unknown): Settings {
  if (!isObj(v)) return DEFAULT_SETTINGS;
  return {
    meralcoRateMode: v.meralcoRateMode === 'manual' || v.meralcoRateMode === 'auto' ? v.meralcoRateMode : DEFAULT_SETTINGS.meralcoRateMode,
    meralcoRateCheckedAt: isStr(v.meralcoRateCheckedAt) ? v.meralcoRateCheckedAt : DEFAULT_SETTINGS.meralcoRateCheckedAt,
    printerName: isStr(v.printerName) ? v.printerName : DEFAULT_SETTINGS.printerName,
    defaultMachineAllowance: isNum(v.defaultMachineAllowance) ? v.defaultMachineAllowance : DEFAULT_SETTINGS.defaultMachineAllowance,
    defaultLabor: isNum(v.defaultLabor) ? v.defaultLabor : DEFAULT_SETTINGS.defaultLabor,
    defaultPackaging: isNum(v.defaultPackaging) ? v.defaultPackaging : DEFAULT_SETTINGS.defaultPackaging,
    defaultTargetMarginPct: isNum(v.defaultTargetMarginPct) ? v.defaultTargetMarginPct : DEFAULT_SETTINGS.defaultTargetMarginPct,
    meralcoRatePerKwh: isNum(v.meralcoRatePerKwh) ? v.meralcoRatePerKwh : DEFAULT_SETTINGS.meralcoRatePerKwh,
    meralcoRateLabel: isStr(v.meralcoRateLabel) ? v.meralcoRateLabel : DEFAULT_SETTINGS.meralcoRateLabel,
    // Older versions stored this as filamentMarkupPct.
    defaultWastePct: isNum(v.defaultWastePct)
      ? v.defaultWastePct
      : isNum(v.filamentMarkupPct)
        ? v.filamentMarkupPct
        : DEFAULT_SETTINGS.defaultWastePct,
    defaultPrinterWatts: isNum(v.defaultPrinterWatts) ? v.defaultPrinterWatts : DEFAULT_SETTINGS.defaultPrinterWatts,
  };
}

export function isSavedProject(v: unknown): v is SavedProject {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.createdAt) &&
    isStr(v.name) &&
    isStr(v.meralcoRateLabel) &&
    isObj(v.breakdown) &&
    isNum(v.breakdown.total) &&
    Array.isArray(v.breakdown.lines)
  );
}

export function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as unknown);
  } catch (err) {
    console.warn(`[formiqo] Could not read "${key}" from storage`, err);
    return undefined;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`[formiqo] Could not save "${key}" (storage full or blocked?)`, err);
  }
}

export function loadFilaments(fallback: () => Filament[]): Filament[] {
  const v = readJson(STORAGE_KEYS.filaments);
  return Array.isArray(v) ? v.filter(isFilament) : fallback();
}

export function loadSettings(): Settings {
  return parseSettings(readJson(STORAGE_KEYS.settings));
}

/** Fill pricing fields missing from projects saved before the profit calculator existed. */
export function normalizeProject(p: SavedProject): SavedProject {
  const b = p.breakdown as Partial<SavedProject['breakdown']> &
    SavedProject['breakdown'] & { markupPct?: unknown; markupAmount?: unknown };
  const num = (x: unknown) => (isNum(x) ? x : 0);
  return {
    ...p,
    breakdown: {
      ...b,
      printingCost: isNum(b.printingCost) ? b.printingCost : b.total,
      wastePct: isNum(b.wastePct) ? b.wastePct : num(b.markupPct),
      wasteAmount: isNum(b.wasteAmount) ? b.wasteAmount : num(b.markupAmount),
      machineAllowance: num(b.machineAllowance),
      labor: num(b.labor),
      packaging: num(b.packaging),
      targetMarginPct: num(b.targetMarginPct),
      suggestedPrice: isNum(b.suggestedPrice) ? b.suggestedPrice : b.total,
      estimatedProfit: num(b.estimatedProfit),
    },
  };
}

export function loadProjects(): SavedProject[] {
  const v = readJson(STORAGE_KEYS.projects);
  return Array.isArray(v) ? v.filter(isSavedProject).map(normalizeProject) : [];
}

/** Full backup shape for export/import between browsers or devices. */
export interface Backup {
  app: 'formiqo';
  version: 1;
  exportedAt: string;
  filaments: Filament[];
  settings: Settings;
  projects: SavedProject[];
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!isObj(data) || data.app !== 'formiqo' || data.version !== 1) {
    throw new Error('That file is not a Formiqo backup.');
  }
  return {
    app: 'formiqo',
    version: 1,
    exportedAt: isStr(data.exportedAt) ? data.exportedAt : new Date().toISOString(),
    filaments: Array.isArray(data.filaments) ? data.filaments.filter(isFilament) : [],
    settings: parseSettings(data.settings),
    projects: Array.isArray(data.projects) ? data.projects.filter(isSavedProject).map(normalizeProject) : [],
  };
}
