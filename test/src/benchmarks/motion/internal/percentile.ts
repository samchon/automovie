/** The smallest value that a share of the values does not exceed. */
export function percentile(
  values: readonly number[],
  fraction: number,
): number {
  const sorted: number[] = [...values].sort(
    (a: number, b: number): number => a - b,
  );
  return sorted[Math.ceil(sorted.length * fraction) - 1]!;
}
