const php = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPeso(value: number): string {
  return php.format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat('en-PH', { maximumFractionDigits: maxFractionDigits }).format(
    Number.isFinite(value) ? value : 0,
  );
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
