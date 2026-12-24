import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";

/**
 * Minimize along one truncated right direction, restricted to the box.
 *
 * On the line y + t d the scalar problem is min ‖r + t B d‖.
 * Recompute B d from the physical rows. The SVD cannot certify a
 * discarded left direction. A candidate still needs an independent
 * upper enclosure before the caller can claim feasible compensation.
 */
export function probeRecoveryPhotoDirection(
  rows: readonly IRecoveryPhotoRow[],
  radii: readonly (number | null)[],
  current: readonly number[],
  residual: readonly number[],
  direction: readonly number[],
): number[] | null {
  let lower: number = -Infinity;
  let upper: number = Infinity;
  for (const [k, radius] of radii.entries()) {
    const d: number = direction[k]!;
    if (radius === null || radius === Infinity || d === 0) continue;
    const endpoint: number = Math.sign(d) * radius;
    lower = Math.max(lower, (-endpoint - current[k]!) / d);
    upper = Math.min(upper, (endpoint - current[k]!) / d);
  }
  let largest: number = 0;
  const response: number[] = rows.map((row: IRecoveryPhotoRow): number => {
    let value: number = 0;
    for (const [k, d] of direction.entries()) value += row.nuisance[k]! * d;
    largest = Math.max(largest, Math.abs(value));
    return value;
  });
  // Detects arithmetic overflow in the directional response norm.
  if (largest === 0 || largest === Infinity) return null;
  let product: number = 0;
  let squared: number = 0;
  for (const [i, value] of response.entries()) {
    const scaled: number = value / largest;
    product += scaled * residual[i]!;
    squared += scaled * scaled;
  }
  const t: number = Math.max(
    lower,
    Math.min(upper, -product / squared / largest),
  );
  // Detects arithmetic overflow in the 1D line-search step.
  if (Math.abs(t) === Infinity || t === 0) return null;
  const trial: number[] = [];
  for (const [k, radius] of radii.entries()) {
    const value: number = current[k]! + t * direction[k]!;
    // Detects arithmetic overflow in the trial nuisance coordinate.
    if (Math.abs(value) === Infinity) return null;
    trial.push(
      radius === null ? value : Math.max(-radius, Math.min(radius, value)),
    );
  }
  return trial;
}
