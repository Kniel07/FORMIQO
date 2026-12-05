import type { CostBreakdown } from '../domain/types';
import { formatNumber, formatPeso } from '../domain/format';

interface Props {
  breakdown: CostBreakdown;
  rateLabel: string;
  title?: string;
}

export function CostBreakdownCard({ breakdown: b, rateLabel, title = 'Cost breakdown' }: Props) {
  return (
    <section className="card breakdown" aria-label={title}>
      <h2>{title}</h2>

      <div className="breakdown-group">
        <h3>Filament</h3>
        {b.lines.length === 0 && <p className="muted">No filament added yet.</p>}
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
        <div className="row subtle">
          <span>Filament subtotal ({formatNumber(b.totalGrams)} g)</span>
          <span>{formatPeso(b.filamentSubtotal)}</span>
        </div>
        <div className="row subtle">
          <span>Markup ({formatNumber(b.markupPct)}%)</span>
          <span>{formatPeso(b.markupAmount)}</span>
        </div>
        <div className="row strong">
          <span>Filament total</span>
          <span>{formatPeso(b.filamentTotal)}</span>
        </div>
      </div>

      <div className="breakdown-group">
        <h3>Electricity (Meralco)</h3>
        <div className="row">
          <span>
            {formatNumber(b.energyKwh, 3)} kWh × {formatPeso(b.ratePerKwh)}/kWh
            <small className="muted block">
              {formatNumber(b.printerWatts)} W × {formatNumber(b.printHoursDecimal)} h · rate: {rateLabel || '—'}
            </small>
          </span>
          <span>{formatPeso(b.electricityCost)}</span>
        </div>
      </div>

      <div className="total">
        <span>Total cost</span>
        <span>{formatPeso(b.total)}</span>
      </div>
    </section>
  );
}
