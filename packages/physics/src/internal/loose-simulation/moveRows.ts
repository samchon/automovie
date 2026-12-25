import type { ILooseSweep } from "./ILooseSweep";
import { solveSmall } from "./solveSmall";
import { turnRigid } from "./turnRigid";

/**
 * Meet some conditions together by moving what they join, each side by its lightness.
 *
 * A condition that misses by `C` pulls with `f`, gives way by `a f` and asks for `C = a f` at the end of the
 * step. A force gives `h²` times the lightness as a way, so one linear system tells all of the forces.
 *
 * @param points Numbers of the points.
 * @param moves By how much each condition grows with each metre of each point: three numbers for each point, for one condition after the other.
 * @param misses What each condition misses. They become the forces.
 * @param gives How much each gives way for the force of each, row by row.
 * @param lag Share by which the stress runs ahead of the strain, the time by which it does over that of the step.
 *   The conditions then miss by that share of their present change too, which the caller adds.
 * @param carriers Rigid bodies that go with them.
 * @returns The forces, against the direction in which each condition grows.
 * @reference Macklin, Storey, Lu, Terdiman, Chentanez, Jeschke and Müller, Small steps in physics simulation,
 *   SCA 2019: one solution of each condition in each of many short steps.
 * @reference [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics): a condition with a give as one solution over the masses that it joins
 */
export function moveRows(
  sweep: ILooseSweep,
  points: ArrayLike<number>,
  moves: Float64Array,
  misses: Float64Array,
  gives: Float64Array,
  lag: number = 0,
  carriers: readonly ICarrier[] = [],
): Float64Array {
  const { length, places, lightness, forces, inerts, thrusts } = sweep;
  const rows: number = misses.length;
  const pointCount: number = points.length;
  const wide: number = 3 * pointCount;
  const square: number = length * length;
  if (rows === 1 && carriers.length === 0) {
    let diag: number = gives[0]!;
    const lagScale: number = square * (1 + lag);
    for (let k: number = 0; k < pointCount; ++k) {
      const light: number = lagScale * lightness[points[k]!]!;
      if (light === 0) continue;
      const a: number = 3 * k;
      const mx: number = moves[a]!;
      const my: number = moves[a + 1]!;
      const mz: number = moves[a + 2]!;
      diag += light * (mx * mx + my * my + mz * mz);
    }
    const pull: number = diag > 0 ? misses[0]! / diag : 0;
    misses[0] = pull;
    if (pull !== 0) {
      for (let k: number = 0; k < pointCount; ++k) {
        const pt: number = points[k]!;
        const scale: number = square * lightness[pt]!;
        const a: number = 3 * k;
        const p3: number = 3 * pt;
        const fx: number = -pull * moves[a]!;
        const fy: number = -pull * moves[a + 1]!;
        const fz: number = -pull * moves[a + 2]!;
        forces[p3]! += fx;
        forces[p3 + 1]! += fy;
        forces[p3 + 2]! += fz;
        if (scale !== 0) {
          places[p3]! += scale * fx;
          places[p3 + 1]! += scale * fy;
          places[p3 + 2]! += scale * fz;
        }
      }
    }
    return misses;
  }
  const matrix: Float64Array = gives.slice();
  for (let k: number = 0; k < points.length; ++k) {
    const light: number = square * (1 + lag) * lightness[points[k]];
    if (light === 0) continue;
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = row; column < rows; ++column) {
        const [a, b]: [number, number] = [
          wide * row + 3 * k,
          wide * column + 3 * k,
        ];
        matrix[rows * row +
          column] +=
          light * (moves[a] * moves[b] +
          moves[a +
          1] * moves[b +
          1] +
          moves[a +
          2] * moves[b +
          2]);
      }
  }
  /** What each condition gives a rigid body for each newton. */
  const turned: readonly Float64Array[] = carriers.map((
    { rigid, moves: own },
  ) => {
    const out: Float64Array = new Float64Array(own.length);
    for (let row: number = 0; row < rows; ++row)
      out.set(turnRigid(inerts, rigid, own.subarray(6 * row, 6 * row + 6)), 6 * row);
    return out;
  });
  for (const [k, { moves: own }] of carriers.entries())
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = row; column < rows; ++column)
        for (let at: number = 0; at < 6; ++at)
          matrix[rows * row +
          column] += square * (1 +
          lag) * own[6 * row +
          at] * turned[k][6 * column +
          at];

  solveSmall(matrix, misses);
  for (let k: number = 0; k < points.length; ++k)
    for (let axis: number = 0; axis < 3; ++axis) {
      let force: number = 0;
      for (let row: number = 0; row < rows; ++row)
        force -= misses[row] * moves[wide * row +
        3 * k +
        axis];
      forces[3 * points[k] + axis] += force;
      places[3 * points[k] + axis] += square * lightness[points[k]] * force;
    }
  for (const [k, { rigid, moves: own }] of carriers.entries()) {
    const way: Float64Array = new Float64Array(6);
    for (let row: number = 0; row < rows; ++row)
      for (let at: number = 0; at < 6; ++at) {
        thrusts[6 * rigid + at] -= misses[row] * own[6 * row + at];
        way[at] -= square * misses[row] * turned[k][6 * row + at];
      }
    for (let at: number = 0; at < 6; ++at)
      sweep.moved[6 * rigid +
      at] += way[at];
  }
  return misses;
}

/** How a rigid body goes with some conditions. */
interface ICarrier {
  /** Its number. */
  readonly rigid: number;

  /** By how much each condition grows with each metre and radian of it, six numbers for each condition. */
  readonly moves: Float64Array;
}
