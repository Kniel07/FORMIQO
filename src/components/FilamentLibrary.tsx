import { useId, useState, type FormEvent } from 'react';
import type { Filament } from '../domain/types';
import { FILAMENT_TYPES } from '../domain/defaults';
import { filamentLabel, pricePerGram } from '../domain/costing';
import { formatPeso, newId } from '../domain/format';
import { NumberField } from './NumberField';
import { ConfirmButton } from './ConfirmButton';

interface Props {
  filaments: Filament[];
  onChange: (next: Filament[]) => void;
}

type Draft = Omit<Filament, 'id' | 'updatedAt'>;
const blankDraft: Draft = { brand: '', type: 'PLA', color: '', spoolWeightG: 1000, spoolPrice: 0 };

export function FilamentLibrary({ filaments, onChange }: Props) {
  const formId = useId();
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const resetForm = () => {
    setDraft(blankDraft);
    setEditingId(null);
    setError('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const brand = draft.brand.trim();
    const type = draft.type.trim();
    if (!brand) return setError('Enter the brand.');
    if (!type) return setError('Enter the filament type.');
    if (draft.spoolWeightG <= 0) return setError('Spool weight must be more than 0 g.');
    if (draft.spoolPrice <= 0) return setError('Enter the current spool price.');

    const record: Filament = {
      ...draft,
      brand,
      type,
      color: draft.color.trim(),
      id: editingId ?? newId(),
      updatedAt: new Date().toISOString(),
    };
    onChange(editingId ? filaments.map((f) => (f.id === editingId ? record : f)) : [...filaments, record]);
    resetForm();
  };

  const startEdit = (f: Filament) => {
    setEditingId(f.id);
    setDraft({ brand: f.brand, type: f.type, color: f.color, spoolWeightG: f.spoolWeightG, spoolPrice: f.spoolPrice });
    setError('');
  };

  const remove = (f: Filament) => {
    onChange(filaments.filter((x) => x.id !== f.id));
    if (editingId === f.id) resetForm();
  };

  const sorted = [...filaments].sort((a, b) => filamentLabel(a).localeCompare(filamentLabel(b)));

  return (
    <div className="stack">
      <section className="card">
        <h2>{editingId ? 'Update filament price' : 'Add filament'}</h2>
        <form onSubmit={submit} className="filament-form" noValidate>
          <div className="field">
            <label htmlFor={`${formId}-brand`}>Brand</label>
            <input
              id={`${formId}-brand`}
              type="text"
              value={draft.brand}
              placeholder="e.g. eSun, Bambu Lab, Polymaker"
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor={`${formId}-type`}>Type</label>
            <input
              id={`${formId}-type`}
              list={`${formId}-types`}
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value })}
            />
            <datalist id={`${formId}-types`}>
              {FILAMENT_TYPES.map((t) => <option key={t} value={t} />)}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor={`${formId}-color`}>Colour (optional)</label>
            <input
              id={`${formId}-color`}
              type="text"
              value={draft.color}
              placeholder="e.g. Black"
              onChange={(e) => setDraft({ ...draft, color: e.target.value })}
            />
          </div>
          <NumberField label="Spool weight" suffix="g" value={draft.spoolWeightG} onChange={(spoolWeightG) => setDraft({ ...draft, spoolWeightG })} />
          <NumberField label="Current spool price" prefix="₱" value={draft.spoolPrice} onChange={(spoolPrice) => setDraft({ ...draft, spoolPrice })} />
          <div className="form-actions">
            <button type="submit" className="btn primary">{editingId ? 'Save price' : 'Add filament'}</button>
            {editingId && <button type="button" className="btn" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
        {error && <p className="warn small" role="alert">{error}</p>}
      </section>

      <section className="card">
        <h2>Filament price list</h2>
        {sorted.length === 0 ? (
          <p className="muted">No filaments yet. Add one above.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Brand</th><th>Type</th><th>Colour</th>
                  <th className="num">Spool</th><th className="num">Price</th><th className="num">Per gram</th>
                  <th>Updated</th><th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((f) => (
                  <tr key={f.id} className={f.id === editingId ? 'editing' : undefined}>
                    <td>{f.brand}</td>
                    <td>{f.type}</td>
                    <td>{f.color || '—'}</td>
                    <td className="num">{f.spoolWeightG} g</td>
                    <td className="num">{formatPeso(f.spoolPrice)}</td>
                    <td className="num">{formatPeso(pricePerGram(f))}</td>
                    <td className="muted">{new Date(f.updatedAt).toLocaleDateString('en-PH')}</td>
                    <td className="row-actions">
                      <button className="btn small" onClick={() => startEdit(f)}>Edit</button>
                      <ConfirmButton onConfirm={() => remove(f)} confirmLabel="Delete?" ariaLabel={`Delete ${filamentLabel(f)}`}>Delete</ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
