import type { ILooseSweep } from "./ILooseSweep";
import { solveSmall } from "./solveSmall";
import { turnRigid } from "./turnRigid";

const NONE: readonly ICarrier[] = [];
const NO_TURNS: readonly Float64Array[] = [];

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
 * @param pivots With private pivot scratch and no carriers, consume the caller's disposable give matrix.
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
  carriers: readonly ICarrier[] = NONE,
  pivots?: Float64Array,
): Float64Array {
  const { length, places, lightness, forces } = sweep;
  const rows: number = misses.length;
  const pointCount: number = points.length;
  const wide: number = 3 * pointCount;
  sweep.workspace?.work.debit("operations", rows * (pointCount + carriers.length));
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
  if (rows === 3 && carriers.length === 0) {
    let m00: number = gives[0]!;
    let m01: number = gives[1]!;
    let m02: number = gives[2]!;
    let m11: number = gives[4]!;
    let m12: number = gives[5]!;
    let m22: number = gives[8]!;
    const lagScale: number = square * (1 + lag);
    const w2: number = 2 * wide;
    for (let k: number = 0; k < pointCount; ++k) {
      const light: number = lagScale * lightness[points[k]!]!;
      if (light === 0) continue;
      const k3: number = 3 * k;
      const a0: number = moves[k3]!;
      const a1: number = moves[k3 + 1]!;
      const a2: number = moves[k3 + 2]!;
      const b0: number = moves[wide + k3]!;
      const b1: number = moves[wide + k3 + 1]!;
      const b2: number = moves[wide + k3 + 2]!;
      const c0: number = moves[w2 + k3]!;
      const c1: number = moves[w2 + k3 + 1]!;
      const c2: number = moves[w2 + k3 + 2]!;
      m00 += light * (a0 * a0 + a1 * a1 + a2 * a2);
      m01 += light * (a0 * b0 + a1 * b1 + a2 * b2);
      m02 += light * (a0 * c0 + a1 * c1 + a2 * c2);
      m11 += light * (b0 * b0 + b1 * b1 + b2 * b2);
      m12 += light * (b0 * c0 + b1 * c1 + b2 * c2);
      m22 += light * (c0 * c0 + c1 * c1 + c2 * c2);
    }
    const least: number = 1 / 1_073_741_824;
    const p0Tol: number = m00 * least;
    const p1Tol: number = m11 * least;
    const p2Tol: number = m22 * least;
    const r0: number = misses[0]!;
    let r1: number = misses[1]!;
    let r2: number = misses[2]!;
    let piv0: number = 0;
    if (m00 > p0Tol) {
      piv0 = m00;
      const s1: number = m01 / piv0;
      if (s1 !== 0) {
        m11 -= s1 * m01;
        m12 -= s1 * m02;
        r1 -= s1 * r0;
      }
      const s2: number = m02 / piv0;
      if (s2 !== 0) {
        m22 -= s2 * m02;
        r2 -= s2 * r0;
      }
    }
    let piv1: number = 0;
    if (m11 > p1Tol) {
      piv1 = m11;
      const s2: number = m12 / piv1;
      if (s2 !== 0) {
        m22 -= s2 * m12;
        r2 -= s2 * r1;
      }
    }
    const p2: number = m22 > p2Tol ? r2 / m22 : 0;
    const p1: number = piv1 !== 0 ? (r1 - m12 * p2) / piv1 : 0;
    const p0: number = piv0 !== 0 ? (r0 - m01 * p1 - m02 * p2) / piv0 : 0;
    misses[0] = p0;
    misses[1] = p1;
    misses[2] = p2;
    if (p0 !== 0 || p1 !== 0 || p2 !== 0) {
      for (let k: number = 0; k < pointCount; ++k) {
        const pt: number = points[k]!;
        const scale: number = square * lightness[pt]!;
        const k3: number = 3 * k;
        const p3: number = 3 * pt;
        const fx: number = -(p0 * moves[k3]! +
          p1 * moves[wide +
          k3]! +
          p2 * moves[w2 +
          k3]!);
        const fy: number = -(p0 * moves[k3 +
          1]! +
          p1 * moves[wide +
          k3 +
          1]! +
          p2 * moves[w2 +
          k3 +
          1]!);
        const fz: number = -(p0 * moves[k3 +
          2]! +
          p1 * moves[wide +
          k3 +
          2]! +
          p2 * moves[w2 +
          k3 +
          2]!);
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
  if (pivots && carriers.length === 0)
    return moveCoupled(sweep, points, moves, misses, gives, lag, carriers, pivots);
  const work = sweep.workspace?.work;
  // The matrix and its pivots, the response to each carrier row and one shared twist.
  const release = work?.reserve(Float64Array.BYTES_PER_ELEMENT *
    (gives.length + rows + (carriers.length ? 6 * (rows * carriers.length + 1) : 0)));
  try {
    work?.debit("traversed", 2 * gives.byteLength);
    return moveCoupled(sweep, points, moves, misses, gives, lag, carriers);
  } finally {
    release?.();
  }
}

/** Assemble the upper triangle and apply the solved forces to all participating masses. */
function moveCoupled(
  sweep: ILooseSweep,
  points: ArrayLike<number>,
  moves: Float64Array,
  misses: Float64Array,
  gives: Float64Array,
  lag: number,
  carriers: readonly ICarrier[],
  pivots?: Float64Array,
): Float64Array {
  const { length, places, lightness, forces, inerts, thrusts } = sweep;
  const rows = misses.length;
  const wide = 3 * points.length;
  const square = length * length;
  const matrix: Float64Array = pivots ? gives : gives.slice();
  for (let k: number = 0; k < points.length; ++k) {
    const light: number = square * (1 + lag) * lightness[points[k]];
    if (light === 0) continue;
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = row; column < rows; ++column) {
        const a: number = wide * row + 3 * k;
        const b: number = wide * column + 3 * k;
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
  const turned: readonly Float64Array[] = carriers.length === 0 ? NO_TURNS : carriers.map((
    { rigid, moves: own },
  ) => {
    const out: Float64Array = new Float64Array(own.length);
    for (let row: number = 0; row < rows; ++row)
      out.set(turnRigid(inerts, rigid, own.subarray(6 * row, 6 * row + 6)), 6 * row);
    return out;
  });
  for (let k = 0; k < carriers.length; ++k) {
    const { moves: own } = carriers[k]!;
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = row; column < rows; ++column)
        for (let at: number = 0; at < 6; ++at)
          matrix[rows * row +
          column] += square * (1 +
          lag) * own[6 * row +
          at] * turned[k][6 * column +
          at];
  }
  solveSmall(matrix, misses, pivots);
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
  if (!carriers.length) return misses;
  const way = new Float64Array(6);
  for (const [k, { rigid, moves: own }] of carriers.entries()) {
    way.fill(0);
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
