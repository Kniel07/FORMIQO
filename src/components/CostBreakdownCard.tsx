import type { CostBreakdown } from '../domain/types';
import { formatNumber, formatPeso } from '../domain/format';

interface Props {
  breakdown: CostBreakdown;
  rateLabel: string;
  title?: string;
}

/** Two-level cost summary: printing cost (filament + electricity), then full production cost. */
export function CostBreakdownCard({ breakdown: b, rateLabel, title = 'Cost breakdown' }: Props) {
  return (
    <section className="card breakdown" aria-label={title}>
      <h2>{title}</h2>

      <div className="breakdown-group">
        <h3>Printing cost</h3>
        {b.lines.length === 0 && <p className="muted small">No filament added yet.</p>}
        {b.lines.map((l, i) => (
          <div className="row" key={`${l.filamentId}-${i}`}>
            <span>
              {l.label}
              <small className="muted block">
                {formatNumber(l.grams)} g × {formatPeso(l.pricePerGram)}/g
              </small>
            </span>
            <span>{formatPeso(l.cost)}</span>
          </div>
        ))}
        {b.wasteAmount > 0 && (
          <div className="row subtle">
            <span>Waste &amp; failed-print allowance ({formatNumber(b.wastePct)}%)</span>
            <span>{formatPeso(b.wasteAmount)}</span>
          </div>
        )}
        <div className="row">
          <span>
            Electricity
            <small className="muted block">
              {formatNumber(b.printHoursDecimal)} h × {formatNumber(b.printerWatts)} W = {formatNumber(b.energyKwh, 3)} kWh ×{' '}
              {formatPeso(b.ratePerKwh)} ({rateLabel || 'Meralco'})
            </small>
          </span>
          <span>{formatPeso(b.electricityCost)}</span>
        </div>
        <div className="row strong">
          <span>Printing cost</span>
          <span>{formatPeso(b.printingCost)}</span>
        </div>
        <small className="muted">Excludes labor, machine depreciation, packaging and profit.</small>
      </div>

      <div className="breakdown-group">
        <h3>Business costs</h3>
        <div className="row">
          <span>Machine depreciation &amp; maintenance</span>
          <span>{formatPeso(b.machineAllowance)}</span>
        </div>
        <div className="row">
          <span>Labor / handling</span>
          <span>{formatPeso(b.labor)}</span>
        </div>
        <div className="row">
          <span>Packaging</span>
          <span>{formatPeso(b.packaging)}</span>
        </div>
      </div>

      <div className="total">
        <span>Total production cost</span>
        <span>{formatPeso(b.total)}</span>
      </div>
    </section>
  );
}
