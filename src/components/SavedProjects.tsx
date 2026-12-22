import { useState } from 'react';
import type { SavedProject } from '../domain/types';
import { formatNumber, formatPeso } from '../domain/format';
import { CostBreakdownCard } from './CostBreakdownCard';
import { ConfirmButton } from './ConfirmButton';

interface Props {
  projects: SavedProject[];
  onDelete: (id: string) => void;
}

export function SavedProjects({ projects, onDelete }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const sorted = [...projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (sorted.length === 0) {
    return (
      <section className="card empty">
        <h2>No saved projects</h2>
        <p className="muted">Use “Save project” on the calculator to keep a record of a costing.</p>
      </section>
    );
  }

  return (
    <div className="stack">
      <p className="muted small">
        Saved costings keep the prices at the time they were saved, so later price changes don’t alter them.
      </p>
      {sorted.map((p) => {
        const open = openId === p.id;
        return (
          <section className="card" key={p.id}>
            <div className="card-head">
              <div>
                <h2>{p.name}</h2>
                <p className="muted small">
                  {new Date(p.createdAt).toLocaleString('en-PH')} · {formatNumber(p.breakdown.totalGrams)} g ·{' '}
                  {formatNumber(p.breakdown.printHoursDecimal)} h
                </p>
              </div>
              <div className="saved-prices">
                <strong className="price">{formatPeso(p.breakdown.suggestedPrice)}</strong>
                <small className="muted">cost {formatPeso(p.breakdown.total)}</small>
              </div>
            </div>
            <div className="actions">
              <button className="btn small" aria-expanded={open} onClick={() => setOpenId(open ? null : p.id)}>
                {open ? 'Hide details' : 'Show details'}
              </button>
              <ConfirmButton onConfirm={() => onDelete(p.id)} confirmLabel="Delete?" ariaLabel={`Delete ${p.name}`}>
                Delete
              </ConfirmButton>
            </div>
            {open && <CostBreakdownCard breakdown={p.breakdown} rateLabel={p.meralcoRateLabel} title="Details" />}
          </section>
        );
      })}
    </div>
  );
}
