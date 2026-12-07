/**
 * Whether a value is the list's first of its kind.
 */
export function first<T>(value: T, at: number, list: readonly T[]): boolean {
  return list.indexOf(value) === at;
}
