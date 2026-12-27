/** PRNG determinístico (mulberry32) para montagem reproduzível em testes. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Amostragem ponderada sem reposição. Pesos <= 0 são ignorados. */
export function weightedSampleWithoutReplacement<T>(
  items: readonly T[],
  weightOf: (item: T) => number,
  count: number,
  rng: () => number = Math.random,
): T[] {
  const pool = [...items];
  const selected: T[] = [];
  const target = Math.min(count, pool.length);

  for (let i = 0; i < target; i += 1) {
    const weights = pool.map((item) => Math.max(0, weightOf(item)));
    const total = weights.reduce((sum, w) => sum + w, 0);
    if (total <= 0) {
      // Sem pesos positivos: Seleção uniforme sobre o restante.
      const index = Math.floor(rng() * pool.length);
      selected.push(pool.splice(index, 1)[0] as T);
      continue;
    }
    let threshold = rng() * total;
    let chosen = pool.length - 1;
    for (let j = 0; j < weights.length; j += 1) {
      threshold -= weights[j] ?? 0;
      if (threshold <= 0) {
        chosen = j;
        break;
      }
    }
    selected.push(pool.splice(chosen, 1)[0] as T);
  }

  return selected;
}
