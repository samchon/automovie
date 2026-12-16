import type { IPickUpDigitSample } from "./IPickUpDigitSample";

/**
 * Fit a pinch at one prepared instant within the clinical joint limits.
 *
 * The contact reader returns the same value for a row in either a full or
 * selected read. A finite-difference column only needs the constrained rows.
 * An interpolated pose can replace the solve only when its clamped joints
 * satisfy every material and neighbour clearance at the new wrist.
 */
export function pickUpDigitProjection(
  read: (angles: readonly number[], rows?: readonly number[]) => number[],
  aperture: number,
  minimums: readonly number[],
  reference: readonly number[],
  limits: readonly (readonly [number, number])[],
  sample?: IPickUpDigitSample,
): IPickUpDigitProjection {
  function limit(values: readonly number[]): number[] {
    return values.map((value, i) => clamp(value, ...limits[i]!));
  }
  function residual(rows: readonly number[]): number[] {
    return [
      aperture - rows[0]!,
      ...minimums.map((minimum, i) => Math.max(0, minimum - rows[i + 1]!)),
    ];
  }
  function score(f: readonly number[]): number {
    return f[0]! ** 2 + 3 * dot(f.slice(1), f.slice(1));
  }
  if (sample !== undefined) {
    const angles: number[] = limit(sample.angles);
    const rows: number[] = read(angles);
    const error: number = Math.abs(aperture - rows[0]!);
    if (error <= sample.tolerance && minimums.every(
      (minimum: number, i: number): boolean => rows[i + 1]! >= minimum,
    )) return { angles, error };
  }
  let angles = limit(reference);
  let rows = read(angles);
  let errors = residual(rows);
  for (let iteration = 0; iteration < 36; ++iteration) {
    if (errors.every((e) => Math.abs(e) < 2e-7)) break;
    const active = [
      0,
      ...minimums.flatMap((b, i) =>
        b + 0.00008 > rows[i + 1]! ? [i + 1] : [],
      ),
    ];
    const columns = limits.map((range, j) => {
      const up: number = range[1] - angles[j]!;
      const down: number = angles[j]! - range[0];
      if (up === 0 && down === 0) return active.map(() => 0);
      const delta: number = up >= 0.14 || up >= down
        ? Math.min(up, 0.14)
        : -Math.min(down, 0.14);
      const input = [...angles];
      input[j] = input[j]! + delta;
      const trial = read(input, active);
      return active.map((r, k) => ((trial[k]! - rows[r]!) * 1000) / delta);
    });
    const jacobian = active.map((_, i) => columns.map((column) => column[i]!));
    const multipliers = solve(
      jacobian.map((a, i) =>
        jacobian.map((b, j) => dot(a, b) + (i === j ? 0.001 : 0)),
      ),
      active.map((r) => errors[r]! * 1000),
    );
    const update = columns.map((column) =>
      clamp(dot(column, multipliers), -12, 12),
    );
    const before = score(errors);
    let improved = false;
    for (const scale of [1, 0.6, 0.3, 0.15, 0.075, 0.035]) {
      const next = limit(angles.map((value, j) => value + scale * update[j]!));
      const sample = read(next);
      const after = residual(sample);
      if (score(after) < before * (1 - 1e-7)) {
        angles = next;
        rows = sample;
        errors = after;
        improved = true;
        break;
      }
    }
    if (!improved) break;
  }
  return { angles, error: Math.sqrt(score(errors)) };
}

/** The residual reports how far the opening or material clearance falls short. */
interface IPickUpDigitProjection {
  /** Clinical joint angles in degrees. */
  angles: number[];
  /** The weighted residual in metres. */
  error: number;
}

function clamp(x: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, x));
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, i) => sum + value * b[i]!, 0);
}

function solve(input: number[][], values: number[]): number[] {
  const size = values.length;
  const rows = input.map((row, i) => [...row, values[i]!]);
  for (let k = 0; k < size; ++k) {
    let pivot = k;
    for (let i = k + 1; i < size; ++i)
      if (Math.abs(rows[i]![k]!) > Math.abs(rows[pivot]![k]!)) pivot = i;
    [rows[k], rows[pivot]] = [rows[pivot]!, rows[k]!];
    const row = rows[k]!;
    const scale = row[k]!;
    for (let j = k; j <= size; ++j) row[j] = row[j]! / scale;
    for (let i = 0; i < size; ++i) {
      if (i === k) continue;
      const other = rows[i]!;
      const weight = other[k]!;
      for (let j = k; j <= size; ++j) other[j] = other[j]! - weight * row[j]!;
    }
  }
  return rows.map((row) => row[size]!);
}
