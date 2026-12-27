export function flag(value: boolean): 0 | 1 {
  return value ? 1 : 0;
}

export function bool(value: number): boolean {
  return value === 1;
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function parseJson<T>(raw: string): T {
  return JSON.parse(raw) as T;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
