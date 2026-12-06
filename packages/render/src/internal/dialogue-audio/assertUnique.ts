/**
 * Refuse an id that repeats, because the report and ducking key on it.
 */
export function assertUnique(kind: string, ids: readonly string[]): void {
  const seen: Set<string> = new Set();
  for (const id of ids) {
    if (seen.has(id))
      throw new Error(`Film sound declares ${kind} id "${id}" more than once.`);
    seen.add(id);
  }
}
