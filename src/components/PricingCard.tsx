import { useState } from 'react';
import type { CostBreakdown } from '../domain/types';
import { priceScenarios, profitAt } from '../domain/costing';
import { formatNumber, formatPeso } from '../domain/format';
import { NumberField } from './NumberField';

/** Suggested selling price from the target margin, plus round-number scenarios and a price tester. */
export function PricingCard({ breakdown: b }: { breakdown: CostBreakdown }) {
  const [testPrice, setTestPrice] = useState(0);
  const scenarios = priceScenarios(b.total);
  const tested = profitAt(testPrice, b.total);

  return (
    <section className="card pricing" aria-label="Selling price">
      <p className="eyebrow">Suggested selling price</p>
      <p className="suggested">{formatPeso(b.suggestedPrice)}</p>
      <div className="row">
        <span>Estimated profit ({formatNumber(b.targetMarginPct)}% margin)</span>
        <strong>{formatPeso(b.estimatedProfit)}</strong>
      </div>

      {scenarios.length > 0 && (
        <>
          <h3 className="mt">Selling price scenarios</h3>
          <table className="scenarios">
            <thead>
              <tr>
                <th>Selling price</th>
                <th className="num">Profit</th>
                <th className="num">Margin</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.price}>
                  <td>{formatPeso(s.price)}</td>
                  <td className="num">{formatPeso(s.profit)}</td>
                  <td className="num">{formatNumber(s.marginPct, 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div className="tester">
        <NumberField label="Try your own price" prefix="₱" value={testPrice} onChange={setTestPrice} />
        {testPrice > 0 && (
          <p className={`small ${tested.profit < 0 ? 'warn' : 'ok'}`} role="status">
            {tested.profit < 0 ? 'Loss' : 'Profit'} {formatPeso(Math.abs(tested.profit))} · margin{' '}
            {formatNumber(tested.marginPct, 1)}%
          </p>
        )}
      </div>

      <small className="muted">Profit excludes platform fees, taxes and delivery.</small>
    </section>
  );
}
