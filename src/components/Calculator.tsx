import { useId, useMemo, useState } from 'react';
import type { Filament, ProjectInput, SavedProject, Settings } from '../domain/types';
import { calculateCost, filamentLabel, pricePerGram } from '../domain/costing';
import { emptyProject } from '../domain/defaults';
import { formatPeso, newId } from '../domain/format';
import { NumberField } from './NumberField';
import { CostBreakdownCard } from './CostBreakdownCard';
import { PricingCard } from './PricingCard';
import { MAX_MARGIN_PCT } from '../domain/costing';

interface Props {
  filaments: Filament[];
  settings: Settings;
  onSave: (project: SavedProject) => void;
  onGoToFilaments: () => void;
}

export function Calculator({ filaments, settings, onSave, onGoToFilaments }: Props) {
  const nameId = useId();
  const [input, setInput] = useState<ProjectInput>(() => emptyProject(settings, filaments[0]?.id));
  const [savedMsg, setSavedMsg] = useState('');

  const breakdown = useMemo(() => calculateCost(input, filaments, settings), [input, filaments, settings]);
  const update = (patch: Partial<ProjectInput>) => {
    setSavedMsg('');
    setInput((prev) => ({ ...prev, ...patch }));
  };
  const updateLine = (index: number, patch: Partial<ProjectInput['lines'][number]>) =>
    update({ lines: input.lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) });

  const missingFilament = input.lines.some((l) => !filaments.some((f) => f.id === l.filamentId));
  const canSave = breakdown.total > 0 && !missingFilament;

  const handleSave = () => {
    const name = input.name.trim() || `Project ${new Date().toLocaleDateString('en-PH')}`;
    onSave({
      id: newId(),
      createdAt: new Date().toISOString(),
      name,
      meralcoRateLabel: settings.meralcoRateLabel,
      breakdown,
    });
    setSavedMsg(`Saved "${name}".`);
  };

  if (filaments.length === 0) {
    return (
      <section className="card empty">
        <h2>Add a filament first</h2>
        <p>Your filament price list is empty. Add the brands and types you use, with their current spool price.</p>
        <button className="btn primary" onClick={onGoToFilaments}>Go to Filament Prices</button>
      </section>
    );
  }

  return (
    <div className="calc-layout">
      <div className="stack">
        <section className="card">
          <h2>Project</h2>
          <div className="field">
            <label htmlFor={nameId}>Project / client name</label>
            <input
              id={nameId}
              type="text"
              value={input.name}
              placeholder="e.g. Keychain batch for Juan"
              onChange={(e) => update({ name: e.target.value })}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Filament used</h2>
            <button
              className="btn"
              onClick={() => update({ lines: [...input.lines, { filamentId: filaments[0]?.id ?? '', grams: 0 }] })}
            >
              + Add filament
            </button>
          </div>
          <p className="muted small">Enter grams from your slicer. Add a row per filament for multi-colour prints.</p>

          {input.lines.map((line, i) => {
            const selected = filaments.find((f) => f.id === line.filamentId);
            return (
              <div className="line" key={i}>
                <div className="field grow">
                  <label htmlFor={`${nameId}-fil-${i}`}>Brand / type</label>
                  <select
                    id={`${nameId}-fil-${i}`}
                    value={line.filamentId}
                    onChange={(e) => updateLine(i, { filamentId: e.target.value })}
                  >
                    {!selected && <option value="">— select filament —</option>}
                    {filaments.map((f) => (
                      <option key={f.id} value={f.id}>
                        {filamentLabel(f)} — {formatPeso(f.spoolPrice)}/{f.spoolWeightG}g
                      </option>
                    ))}
                  </select>
                  {selected && (
                    <small className="hint">{formatPeso(pricePerGram(selected))} per gram</small>
                  )}
                </div>
                <NumberField
                  label="Used"
                  suffix="g"
                  value={line.grams}
                  onChange={(grams) => updateLine(i, { grams })}
                />
                <button
                  className="btn icon danger"
                  aria-label={`Remove filament row ${i + 1}`}
                  disabled={input.lines.length === 1}
                  onClick={() => update({ lines: input.lines.filter((_, j) => j !== i) })}
                >
                  ×
                </button>
              </div>
            );
          })}
        <div className="grid-2 waste-row">
            <NumberField
              label="Waste allowance"
              suffix="%"
              value={input.wastePct}
              onChange={(wastePct) => update({ wastePct })}
              hint="Failed prints, purge and spool ends, as % of filament cost. Use 20–30%+ for multicolour AMS lite prints."
            />
          </div>
        </section>

        <section className="card">
          <h2>Print time &amp; power</h2>
          <div className="grid-3">
            <NumberField label="Hours" suffix="h" step={1} value={input.printHours} onChange={(printHours) => update({ printHours })} />
            <NumberField label="Minutes" suffix="min" step={1} value={input.printMinutes} onChange={(printMinutes) => update({ printMinutes })} />
            <NumberField
              label={settings.printerName ? `Printer power (${settings.printerName})` : 'Printer power'}
              suffix="W"
              value={input.printerWatts}
              onChange={(printerWatts) => update({ printerWatts })}
              hint="Average draw while printing"
            />
          </div>
        </section>

        <section className="card">
          <h2>Business costs (per print)</h2>
          <div className="grid-3">
            <NumberField
              label="Machine allowance"
              prefix="₱"
              value={input.machineAllowance}
              onChange={(machineAllowance) => update({ machineAllowance })}
              hint="Depreciation & maintenance"
            />
            <NumberField label="Labor / handling" prefix="₱" value={input.labor} onChange={(labor) => update({ labor })} />
            <NumberField label="Packaging" prefix="₱" value={input.packaging} onChange={(packaging) => update({ packaging })} />
          </div>
        </section>

        <section className="card">
          <h2>Pricing</h2>
          <div className="grid-3">
            <NumberField
              label="Target profit margin"
              suffix="%"
              value={input.targetMarginPct}
              onChange={(targetMarginPct) => update({ targetMarginPct: Math.min(targetMarginPct, MAX_MARGIN_PCT) })}
              hint="Profit as a share of the selling price"
            />
          </div>
        </section>
      </div>

      <aside className="stack sticky">
        <PricingCard breakdown={breakdown} />
        <CostBreakdownCard breakdown={breakdown} rateLabel={settings.meralcoRateLabel} />
        <div className="actions">
          <button className="btn primary" disabled={!canSave} onClick={handleSave}>Save project</button>
          <button
            className="btn"
            onClick={() => {
              setSavedMsg('');
              setInput(emptyProject(settings, filaments[0]?.id));
            }}
          >
            New / clear
          </button>
        </div>
        {missingFilament && <p className="warn small">Pick a filament for every row.</p>}
        {savedMsg && <p className="ok small" role="status">{savedMsg}</p>}
      </aside>
    </div>
  );
}
