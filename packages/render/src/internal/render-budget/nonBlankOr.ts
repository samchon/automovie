/**
 * The value, or the fallback when the value is empty or only whitespace.
 */
export function nonBlankOr(value: string, fallback: string): string {
  return value.trim().length === 0 ? fallback : value;
}
