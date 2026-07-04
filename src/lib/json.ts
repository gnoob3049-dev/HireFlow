/** Helpers for working with JSON-encoded array fields in SQLite via Prisma */

export function parseJsonArray<T = string>(value: string | null | undefined): T[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function stringifyJsonArray(value: unknown[]): string {
  return JSON.stringify(value ?? []);
}

export function parseJsonObject<T = unknown>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function stringifyJsonObject(value: unknown): string {
  return JSON.stringify(value ?? null);
}
