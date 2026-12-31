import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieRigMaterial } from "@automovie/interface";

import { comparePressure } from "./comparePressure";

/** Deepest indentation at this load, including the far end of a pressure plateau. */
export function readLayerDepth(
  { rows, area: face, greatest }: IAutoMovieRigMaterial.IPressed,
  force: number,
  area: number,
): number {
  if (area <= 0) return greatest;
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (comparePressure(force, area, rows[mid]!.force, face) >= 0) lo = mid + 1;
    else hi = mid;
  }
  const last = lo === rows.length;
  const end = last ? lo - 1 : lo;
  const right = rows[end]!;
  if (last && right.depth === greatest) return greatest;
  const left = rows[end - 1];
  const from = left?.force ?? 0;
  const to = right.force;
  // Continue the final segment to the hard stop, including a flat final row.
  if (to === from) return greatest;
  const near = left?.depth ?? 0;
  if (comparePressure(force, area, from, face) === 0) return near;
  // Round depth once. Neither pressure nor the slope needs to fit in a double.
  const [unit, load, contact, test, low, high, a, b] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    1, force, area, face, from, to, near, right.depth,
  ]);
  const width = (high! - low!) * contact!;
  const offset = load! * test! - low! * contact!;
  const depth = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: a! * width + (b! - a!) * offset, exponent: 0 },
    { significand: width * unit!, exponent: 0 },
  );
  return Math.min(depth, greatest);
}
