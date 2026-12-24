import { solveDense } from "./solveDense";

/** Greatest number of steps. The digits double from a begin within half of the way in six. */
const STEPS: number = 12;

/** Greatest number of halvings of one step. */
const HALVINGS: number = 4;

/**
 * A step this many times longer than a trial step moves the end by less than a trial step
 * can be told from rounding. The end then does not follow the begin.
 */
const LOOSE: number = 1_048_576;

/** How the misses follow the numbers, row by row. It is kept from one solve to the next. */
export interface ITangent {
  matrix: Float64Array | null;
}

/**
 * Find the numbers of a begin that bring every miss of its end within 1.
 *
 * The change of the misses is measured by one trial for each number and then corrected by
 * what each step really did, so a step costs one flight. When a corrected one no longer
 * leads down, it is measured anew once.
 *
 * @param evaluate Give the misses, each as a multiple of what counts as met, or `null`
 *   where nothing flies.
 * @param sizes Trial step of each number.
 * @reference Broyden, A Class of Methods for Solving Nonlinear Simultaneous Equations,
 *   Mathematics of Computation 19, 1965. Halving: Deuflhard, Newton Methods for Nonlinear
 *   Problems, 2004, section 3.3.
 */
export function solveShot(
  evaluate: (values: Float64Array) => Float64Array | null,
  first: Float64Array,
  sizes: Float64Array,
  tangent: ITangent,
): { readonly type: "met" | "loose" | "spent"; readonly values: Float64Array; readonly miss: number } {
  const count: number = first.length;
  const size = (misses: Float64Array): number => misses.reduce((most, one) => Math.max(most, Math.abs(one)), 0);
  let values: Float64Array = first.slice();
  let misses: Float64Array | null = evaluate(values);
  if (!misses) return { type: "spent", values, miss: Infinity };
  let fresh: boolean = false;
  for (let step: number = 0; size(misses) > 1; ++step) {
    if (step >= STEPS) return { type: "spent", values, miss: size(misses) };
    if (!tangent.matrix) {
      const matrix: Float64Array = new Float64Array(count * count);
      for (let column: number = 0; column < count; ++column) {
        const trial: Float64Array = values.slice();
        trial[column] += sizes[column];
        const moved: Float64Array | null = evaluate(trial);
        if (!moved) return { type: "spent", values, miss: size(misses) };
        for (let row: number = 0; row < count; ++row) matrix[count * row + column] = (moved[row] - misses[row]) / sizes[column];
      }
      tangent.matrix = matrix;
      fresh = true;
    }
    const matrix: Float64Array = tangent.matrix;
    const move: Float64Array = solveDense(matrix, misses.map((one) => -one));
    if (!move.every((one, column) => Math.abs(one) <= LOOSE * sizes[column])) {
      if (fresh) return { type: "loose", values, miss: size(misses) };
      tangent.matrix = null;
      continue;
    }
    let next: Float64Array | null = null;
    let taken: Float64Array = values;
    let part: number = 1;
    for (let halving: number = 0; halving <= HALVINGS; ++halving, part /= 2) {
      const share: number = part;
      taken = values.map((one, column) => one + share * move[column]);
      next = evaluate(taken);
      if (next && size(next) < size(misses)) break;
      next = null;
    }
    if (!next) {
      if (fresh) return { type: "spent", values, miss: size(misses) };
      tangent.matrix = null;
      continue;
    }
    const long: number = move.reduce((sum, one) => sum + part * one * part * one, 0);
    const before: Float64Array = misses;
    const after: Float64Array = next;
    tangent.matrix = matrix.map((one, at) => {
      const [row, column]: [number, number] = [Math.floor(at / count), at % count];
      // The tangent foretold that this share of the miss is gone.
      return one + ((after[row] - (1 - part) * before[row]) * part * move[column]) / long;
    });
    [values, misses, fresh] = [taken, after, false];
  }
  return { type: "met", values, miss: size(misses) };
}
