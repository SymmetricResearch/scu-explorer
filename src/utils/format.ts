/**
 * Safe number formatting utility
 * Prevents crashes from undefined.toFixed() calls
 */

export function fmt(n: unknown, digits = 2, dash = '—'): string {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? v.toFixed(digits) : dash;
}

export function fmtInt(n: unknown, dash = '—'): string {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? Math.round(v).toString() : dash;
}

export function fmtPercent(n: unknown, digits = 1, dash = '—'): string {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? `${(v * 100).toFixed(digits)}%` : dash;
}