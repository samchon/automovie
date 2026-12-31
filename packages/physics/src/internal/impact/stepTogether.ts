import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IImpactAim } from "./IImpactAim";
import { eliminateRows } from "./eliminateRows";

/**
 * Take one Newton step for the pushes of several touches at once.
 *
 * Each touch is taken as it stands at the present pushes: open, held, or sliding along
 * its present direction. The conditions of all together are then linear in the pushes.
 * Where several touches share one push in more than one way, the spare ones keep theirs.
 * When `regularize > 0`, adds dimensionless diagonal Tikhonov damping on active coupled
 * rows for the total impulse `(M + λD)(p + Δp) = r + Mp`, clearing artificial nullspace
 * stress (such as opposing tangential squeeze trapped on a friction-cone rim) while
 * leaving open and fixed rows exact.
 *
 * It may lead away where a touch changes from one of these to another, so its result is
 * only a trial.
 *
 * @param inverse Speed along each row by a unit push along each other row.
 * @param regularize Optional dimensionless diagonal damping (`0` for exact unregularized Newton).
 * @returns The pushes after the step.
 * @reference Alart and Curnier, A Mixed Formulation for Frictional Contact Problems
 *   Prone to Newton Like Solution Methods, Computer Methods in Applied Mechanics and
 *   Engineering 92, 1991: a touch and its friction as the root of a projection, and its
 *   Newton step.
 */
export function stepTogether(
  inverse: Float64Array,
  aims: readonly IImpactAim[],
  pushes: Float64Array,
  speeds: Float64Array,
  regularize: number = 0,
  proximal: Float64Array | null = null,
  work: {
    rows?: number[];
    matrix?: Float64Array;
    right?: Float64Array;
    both?: Float64Array;
    coupled?: Uint8Array;
  } = {},
  next: Float64Array = new Float64Array(pushes.length),
  lagged: boolean = false,
): Float64Array {
  const size: number = speeds.length;
  // A workspace belongs to one group with unchanged contact rows.
  work.rows ??= aims.flatMap((
    { contact: { row, wide, friction } },
  ) =>
    (wide && friction > 0 ? [row, row + 1, row + 2] : [row]));
  const rows: readonly number[] = work.rows;
  const count: number = rows.length;
  const matrix = (work.matrix ??= new Float64Array(count * count)).fill(0);
  const right = (work.right ??= new Float64Array(count)).fill(0);
  const coupled = (work.coupled ??= new Uint8Array(count)).fill(0);
  let at: number = 0;

  /** Ask for a change of a speed, as a share of it. */
  function ask(line: number, row: number, weight: number): void {
    for (const [column, other] of rows.entries())
      matrix[line * count +
      column] +=
      weight * inverse[row * size +
      other];
  }

  for (
    const { contact: { row, wide, friction, normal, values }, aim, fixed } of
    aims
  ) {
    const reached: number = fixed ?? pushes[row] - (speeds[row] - aim) / normal;
    const open: boolean = reached <= 0;
    if (fixed !== null || open) {
      matrix[at * count + at] = normal;
      right[at] = normal * ((open ? 0 : reached) - pushes[row]);
    } else {
      ask(at, row, 1);
      right[at] = aim - speeds[row];
      coupled[at] = 1;
    }
    if (!wide || friction <= 0) {
      ++at;
      continue;
    }
    // A speed across the normal counts as the push that would stop it alone.
    const weight: number = values[0] > 0 ? values[0] : normal;
    const wish: readonly number[] = [1, 2].map(
      (side) => pushes[row + side] - speeds[row + side] / weight,
    );
    const length: number = AutoMovieGeometryMath.hypot(wish[0]!, wish[1]!);
    const radius: number = open ? 0 : friction * reached;
    const along0: number = length > 0 ? wish[0]! / length : 0;
    const along1: number = length > 0 ? wish[1]! / length : 0;
    const alongPair: readonly [number, number] = [along0, along1];
    for (const side of [0, 1]) {
      const line: number = at + 1 + side;
      const present: number = pushes[row + 1 + side];
      if (open) {
        matrix[line * count + line] += weight;
        right[line] = -weight * present;
        continue;
      }
      if (length <= radius) {
        ask(line, row + 1 + side, 1);
        right[line] = -speeds[row + 1 + side];
        coupled[line] = 1;
        continue;
      }
      matrix[line * count + line] += weight;
      right[line] = -weight * present;
      coupled[line] = 1;
      const along: number = alongPair[side]!;
      // Differentiate the direction at the projected radius. The normal
      // equation eliminates the change of radius, leaving the signed
      // current impulse on the right, even for a tensile Newton trial.
      // A stalled probe may instead lag the radius for this derivative.
      // Both agree at a root. Acceptance always uses the projected disk.
      const pushShare: number = (lagged ? friction * Math.max(0, pushes[row]!) : radius) / length;
      right[line] += weight * friction * pushes[row]! * along;
      matrix[line * count + at] -= weight * friction * along;
      for (const other of [0, 1]) {
        const turn: number =
          pushShare * ((side === other ? 1 : 0) - along * alongPair[other]!);
        matrix[line * count + at + 1 + other] -= weight * turn;
        ask(line, row + 1 + other, turn);
      }
    }
    at += 3;
  }
  // Factor the damped matrix once. Damping the increment alone preserves
  // every root, while damping the total can release redundant rim forces.
  const width: number = proximal === null ? 1 : 2;
  const rights: Float64Array = proximal === null ? right : (work.both ??= new Float64Array(2 * count));
  if (proximal !== null)
    for (let i: number = 0; i < count; ++i) {
      rights[2 * i] = right[i]!;
      rights[2 * i + 1] = right[i]!;
    }
  if (regularize > 0) {
    for (let i: number = 0; i < count; ++i) {
      if (coupled[i] === 0) continue;
      const diag: number = matrix[i * count + i]!;
      if (diag > 0) {
        const shift: number = regularize * diag;
        matrix[i * count + i] = diag + shift;
        rights[width * i]! -= shift * pushes[rows[i]!]!;
      }
    }
  }
  const { solution } = eliminateRows(matrix, rights, count, width);
  if (next !== pushes) next.set(pushes);
  if (proximal !== null) proximal.set(pushes);
  for (const [index, row] of rows.entries()) {
    next[row] += solution[width * index]!;
    if (proximal !== null) proximal[row] += solution[width * index + 1]!;
  }
  return next;
}
