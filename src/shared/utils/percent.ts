/**
 * Retorna a porcentagem arredondada a 1 casa decimal, ou null quando a base é zero.
 * null impede a exibição de "0%" enganoso quando não há dados ingeridos.
 */
export function percent(part: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((part / total) * 1000) / 10;
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1).replace('.', ',')}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
