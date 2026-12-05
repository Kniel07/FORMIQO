import { useEffect, useId, useState } from 'react';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  prefix?: string;
  step?: number | 'any';
  min?: number;
  hint?: string;
  hideLabel?: boolean;
}

/**
 * Numeric input that keeps the raw text while typing (so "1." or "" don't jump),
 * and reports a parsed number (empty/invalid → 0). Negative values are blocked.
 */
export function NumberField({
  label, value, onChange, suffix, prefix, step = 'any', min = 0, hint, hideLabel,
}: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(() => (value === 0 ? '' : String(value)));

  // Sync when the value is changed from outside (e.g. form reset).
  useEffect(() => {
    const parsed = text === '' ? 0 : Number(text);
    if (parsed !== value) setText(value === 0 ? '' : String(value));
  }, [value]);

  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>{label}</label>
      <div className="input-affix">
        {prefix && <span className="affix" aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={text}
          placeholder="0"
          onChange={(e) => {
            const raw = e.target.value;
            setText(raw);
            const n = raw === '' ? 0 : Number(raw);
            onChange(Number.isFinite(n) && n >= min ? n : 0);
          }}
        />
        {suffix && <span className="affix" aria-hidden="true">{suffix}</span>}
      </div>
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}
