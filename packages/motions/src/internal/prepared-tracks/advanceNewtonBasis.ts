/** Multiply a normalized falling factorial by (x - k)/(k + 1), in place. */
export function advanceNewtonBasis(row: number[], k: number): void {
  // Descending powers preserve both inputs of each recurrence step.
  row[k + 1] = row[k]! / (k + 1);
  for (let p: number = k; p > 0; --p)
    row[p] = row[p - 1]! / (k + 1) - (row[p]! * k) / (k + 1);
  row[0] = 0;
}
