import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ILoadOutcome } from "./ILoadOutcome";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { farthestForce } from "./farthestForce";

/** Total force, and the moment about it. */
const ROWS: number = 4;

/** Rounding of a few hundred four-term updates, below which a share is zero. */
const ROUNDING: number = 256 * Number.EPSILON;

/** Higham rounding factor matching `preparePivotGate(4)` with `NESTED_COORDINATE_OPERATIONS = 64`. */
const PIVOT_ROUNDING: number = ((ROWS + 64) * Number.EPSILON) / 2;

/**
 * Factor a 4x4 row-major matrix in place by partial-pivot LU into `lu` and row permutation `piv`.
 * Mirrors `eliminateDenseRows` + `preparePivotGate(4)` with zero heap allocations.
 */
function factor4x4(src: Float64Array, lu: Float64Array, piv: Int32Array): boolean {
  for (let i: number = 0; i < 16; ++i) lu[i] = src[i]!;
  piv[0] = 0;
  piv[1] = 1;
  piv[2] = 2;
  piv[3] = 3;
  let carried: number = 1;
  for (let col: number = 0; col < 4; ++col) {
    let best: number = col;
    let bestAbs: number = Math.abs(lu[col * 4 + col]!);
    for (let row: number = col + 1; row < 4; ++row) {
      const cand: number = Math.abs(lu[row * 4 + col]!);
      if (cand > bestAbs) {
        bestAbs = cand;
        best = row;
      }
    }
    const leadOff: number = best * 4;
    let taken: number = 0;
    for (let prior: number = 0; prior < col; ++prior)
      taken += Math.abs(lu[leadOff + prior]! * lu[prior * 4 + col]!);
    const reach: number = Math.abs(lu[leadOff + col]!);
    const gate: number = PIVOT_ROUNDING * (taken * carried);
    if (!(reach > gate && reach < Infinity)) return false;
    carried = Math.max(carried, taken / reach);
    if (best !== col) {
      const colOff: number = col * 4;
      for (let k: number = 0; k < 4; ++k) {
        const tmp: number = lu[colOff + k]!;
        lu[colOff + k] = lu[leadOff + k]!;
        lu[leadOff + k] = tmp;
      }
      const pTmp: number = piv[col]!;
      piv[col] = piv[best]!;
      piv[best] = pTmp;
    }
    const diagOff: number = col * 4;
    const diag: number = lu[diagOff + col]!;
    for (let row: number = col + 1; row < 4; ++row) {
      const rowOff: number = row * 4;
      const factor: number = lu[rowOff + col]! / diag;
      lu[rowOff + col] = factor;
      for (let k: number = col + 1; k < 4; ++k)
        lu[rowOff + k]! -= factor * lu[diagOff + k]!;
    }
  }
  return true;
}

/** Solve `A * out = rhs` using factored `(lu, piv)` in place with zero allocations. */
function solve4x4(lu: Float64Array, piv: Int32Array, rhs: Float64Array, out: Float64Array): void {
  out[0] = rhs[piv[0]!]!;
  out[1] = rhs[piv[1]!]!;
  out[2] = rhs[piv[2]!]!;
  out[3] = rhs[piv[3]!]!;
  out[1]! -= lu[4]! * out[0]!;
  out[2]! -= lu[8]! * out[0]! + lu[9]! * out[1]!;
  out[3]! -= lu[12]! * out[0]! + lu[13]! * out[1]! + lu[14]! * out[2]!;
  out[3] = out[3]! / lu[15]!;
  out[2] = (out[2]! - lu[11]! * out[3]!) / lu[10]!;
  out[1] = (out[1]! - lu[6]! * out[2]! - lu[7]! * out[3]!) / lu[5]!;
  out[0] = (out[0]! - lu[1]! * out[1]! - lu[2]! * out[2]! - lu[3]! * out[3]!) / lu[0]!;
}

/** Solve `A^T * out = rhs` using factored `(lu, piv)` in place with scratch `tmp` and zero allocations. */
function solve4x4Transposed(
  lu: Float64Array,
  piv: Int32Array,
  rhs: Float64Array,
  tmp: Float64Array,
  out: Float64Array,
): void {
  const c0: number = rhs[0]! / lu[0]!;
  const c1: number = (rhs[1]! - lu[1]! * c0) / lu[5]!;
  const c2: number = (rhs[2]! - lu[2]! * c0 - lu[6]! * c1) / lu[10]!;
  const c3: number = (rhs[3]! - lu[3]! * c0 - lu[7]! * c1 - lu[11]! * c2) / lu[15]!;
  tmp[0] = c0;
  tmp[1] = c1;
  tmp[2] = c2;
  tmp[3] = c3;
  // L^T z = y
  tmp[2]! -= lu[14]! * tmp[3]!;
  tmp[1]! -= lu[13]! * tmp[3]! + lu[9]! * tmp[2]!;
  tmp[0]! -= lu[12]! * tmp[3]! + lu[8]! * tmp[2]! + lu[4]! * tmp[1]!;
  out[piv[0]!] = tmp[0]!;
  out[piv[1]!] = tmp[1]!;
  out[piv[2]!] = tmp[2]!;
  out[piv[3]!] = tmp[3]!;
}

/**
 * Prepare the search over the loads that contacts put on a body.
 *
 * It is the revised simplex method over every force of the round friction
 * cones. The force that enters is the best one of all cones in closed form, so
 * nothing is sampled, and four forces at most carry any balanced load. Seen from
 * the other side it is Kelley's method of cutting planes, which may drop the
 * planes that no longer touch (Eaves and Zangwill, Generalized Cutting Plane
 * Algorithms, SIAM J. Control 9, 1971). A lexicographic order breaks ties, so
 * that loads of zero cannot make the search turn in a circle (Dantzig, Orden and
 * Wolfe, Pacific J. Math. 5, 1955).
 *
 * @param push The demanded total force, whose vertical part is one.
 * @param demand Total force and, over the extent, moment about it.
 * @param extent Farthest contact from the mean of all, metres.
 */
export function prepareLoadSearch(
  bearings: readonly IBearing[],
  push: Vector,
  demand: Float64Array,
  extent: number,
) {
  /** Contact of each basic force, -1 where the demand is still missing. */
  const owners: Int32Array = new Int32Array(ROWS).fill(-1);
  const forces: Float64Array = new Float64Array(3 * ROWS);
  /** Place that a unit of each basic force gives the total force, metres. */
  const places: Float64Array = new Float64Array(2 * ROWS);
  const shares: Float64Array = new Float64Array(ROWS);
  /** The basis in terms of an earlier one, which orders equal shares. */
  const order: Float64Array = new Float64Array(ROWS * ROWS);
  /** Flat row-major 4x4 basis matrix (row * 4 + col) and its LU factor + row pivot. */
  const basis: Float64Array = new Float64Array(16);
  const trialBasis: Float64Array = new Float64Array(16);
  const lu: Float64Array = new Float64Array(16);
  const trialLu: Float64Array = new Float64Array(16);
  const piv: Int32Array = new Int32Array(4);
  const trialPiv: Int32Array = new Int32Array(4);
  for (let row: number = 0; row < ROWS; ++row) {
    const sign: number = demand[row]! < 0 ? -1 : 1;
    shares[row] = Math.abs(demand[row]!);
    order[row * ROWS + row] = 1;
    basis[row * 4 + row] = sign;
    lu[row * 4 + row] = sign;
    piv[row] = row;
  }

  // The entering force: its contact, its column, its place and its trade against the basis.
  let entering: number = -1;
  let force: Float64Array = new Float64Array(3);
  let trial: Float64Array = new Float64Array(3);
  const column: Float64Array = new Float64Array(ROWS);
  const trade: Float64Array = new Float64Array(ROWS);
  const worths: Float64Array = new Float64Array(ROWS);
  const prices: Float64Array = new Float64Array(ROWS);
  const tmpSolve: Float64Array = new Float64Array(ROWS);
  const place: Float64Array = new Float64Array(2);

  /** Find the contact force that a plane values most. */
  function seek(moment: Vector, x: number, y: number, z: number): number {
    let best: number = -Infinity;
    entering = -1;
    for (let index: number = 0; index < bearings.length; ++index) {
      const bearing: IBearing = bearings[index]!;
      const { arm } = bearing;
      const value: number = farthestForce(
        bearing,
        moment.y * arm.z - moment.z * arm.y - x,
        moment.z * arm.x - moment.x * arm.z - y,
        moment.x * arm.y - moment.y * arm.x - z,
        trial,
      );
      if (value > best) {
        best = value;
        entering = index;
        const other: Float64Array = force;
        force = trial;
        trial = other;
      }
    }
    return best;
  }

  /** Express the entering force in the basis. */
  function weigh(): void {
    const { arm } = bearings[entering]!;
    const x: number = force[0]!;
    const y: number = force[1]!;
    const z: number = force[2]!;
    const momentX: number = arm.y * z - arm.z * y;
    const momentY: number = arm.z * x - arm.x * z;
    const momentZ: number = arm.x * y - arm.y * x;
    column[0] = x;
    column[1] = y;
    column[2] = z;
    column[3] = (momentX * push.x + momentY * push.y + momentZ * push.z) / extent;
    place[0] = momentZ;
    place[1] = -momentX;
    solve4x4(lu, piv, column, trade);
  }

  /** Whether one basic force runs out before another as the entering one grows. */
  function precedes(row: number, other: number): boolean {
    const gap: number = shares[row]! / trade[row]! -
      shares[other]! / trade[other]!;
    if (Math.abs(gap) > ROUNDING) return gap < 0;
    for (let i: number = 0; i < ROWS; ++i) {
      const step: number =
        order[row * ROWS +
          i]! / trade[row]! -
          order[other * ROWS +
          i]! / trade[other]!;
      if (Math.abs(step) > ROUNDING) return step < 0;
    }
    return false;
  }

  /**
   * Put the entering force into the basis in the place of another.
   *
   * @returns False where the forces would be too parallel to be told apart, and
   *   the basis stays as it is.
   */
  function exchange(leaving: number): boolean {
    for (let i: number = 0; i < 16; ++i) trialBasis[i] = basis[i]!;
    trialBasis[leaving] = column[0]!;
    trialBasis[4 + leaving] = column[1]!;
    trialBasis[8 + leaving] = column[2]!;
    trialBasis[12 + leaving] = column[3]!;
    if (!factor4x4(trialBasis, trialLu, trialPiv)) return false;
    for (let i: number = 0; i < 16; ++i) {
      basis[i] = trialBasis[i]!;
      lu[i] = trialLu[i]!;
    }
    piv[0] = trialPiv[0]!;
    piv[1] = trialPiv[1]!;
    piv[2] = trialPiv[2]!;
    piv[3] = trialPiv[3]!;
    const pivot: number = trade[leaving]!;
    shares[leaving] = shares[leaving]! / pivot;
    for (let i: number = 0; i < ROWS; ++i)
      order[leaving * ROWS + i] = order[leaving * ROWS + i]! / pivot;
    for (let row: number = 0; row < ROWS; ++row) {
      if (row === leaving) continue;
      const part: number = trade[row]!;
      const share: number = shares[row]! - part * shares[leaving]!;
      shares[row] = Math.abs(share) > ROUNDING ? share : 0;
      for (let i: number = 0; i < ROWS; ++i)
        order[row * ROWS +
          i] =
          order[row * ROWS +
          i]! - part * order[leaving * ROWS +
          i]!;
    }
    owners[leaving] = entering;
    forces[3 * leaving] = force[0]!;
    forces[3 * leaving + 1] = force[1]!;
    forces[3 * leaving + 2] = force[2]!;
    places[2 * leaving] = place[0]!;
    places[2 * leaving + 1] = place[1]!;
    return true;
  }

  /**
   * Raise a goal until it is as good as asked for, or has no end.
   *
   * @param toX Weight of the place of the total force along x.
   * @param toZ Weight of that place along z.
   * @param missing Weight of the part of the demand that no contact carries.
   */
  function climb(
    toX: number,
    toZ: number,
    missing: number,
    enough: (excess: number, value: number, held: number) => boolean,
  ): ILoadOutcome {
    for (let left: number = DIGITS * (bearings.length + ROWS);; --left) {
      let value: number = 0;
      let x: number = 0;
      let z: number = 0;
      let held: number = 0;
      for (let row: number = 0; row < ROWS; ++row) {
        const placeX: number = places[2 * row]!;
        const placeZ: number = places[2 * row + 1]!;
        const worth: number = owners[row]! < 0
          ? missing
          : toX * placeX + toZ * placeZ;
        worths[row] = worth;
        const share: number = shares[row]!;
        value += worth * share;
        held += share;
        x += share * placeX;
        z += share * placeZ;
      }
      solve4x4Transposed(lu, piv, worths, tmpSolve, prices);
      const forceX: number = prices[0]!;
      const forceY: number = prices[1]!;
      const forceZ: number = prices[2]!;
      const turn: number = prices[3]! / extent;
      const plane: Pick<ILoadOutcome, "moment" | "force"> = {
        moment: {
          x: -toZ - turn * push.x,
          y: -turn * push.y,
          z: toX - turn * push.z,
        },
        force: { x: forceX, y: forceY, z: forceZ },
      };
      const excess: number = seek(plane.moment, forceX, forceY, forceZ);
      if (entering < 0 || left === 0 || enough(excess, value, held))
        return { value, open: false, x, z, held, excess, ...plane };
      weigh();
      let leaving: number = -1;
      for (let row: number = 0; row < ROWS; ++row)
        if (
          trade[row]! > SUPPORT_RESOLUTION &&
          (leaving < 0 ||
          precedes(row, leaving))
        )
          leaving = row;
      if (leaving < 0) {
        // Contacts that squeeze without moving the place gain nothing but rounding.
        if (excess <= SUPPORT_RESOLUTION * extent)
          return { value, open: false, x, z, held, excess, ...plane };
        let openX: number = place[0]!;
        let openZ: number = place[1]!;
        for (let row: number = 0; row < ROWS; ++row) {
          openX -= trade[row]! * places[2 * row]!;
          openZ -= trade[row]! * places[2 * row + 1]!;
        }
        return { value, open: true, x: openX, z: openZ, held, excess, ...plane };
      }
      // The excess then says what the plane leaves unproven.
      if (!exchange(leaving))
        return { value, open: false, x, z, held, excess, ...plane };
    }
  }

  /** Let contact forces of zero stand in for what no longer is missing. */
  function settle(): void {
    for (let row: number = 0; row < ROWS; ++row) {
      if (owners[row]! >= 0) continue;
      shares[row] = 0;
      for (const sign of [1, -1]) {
        worths[0] = 0;
        worths[1] = 0;
        worths[2] = 0;
        worths[3] = 0;
        worths[row] = sign;
        solve4x4Transposed(lu, piv, worths, tmpSolve, prices);
        const turn: number = prices[3]! / extent;
        const reach: number = seek(
          { x: turn * push.x, y: turn * push.y, z: turn * push.z },
          -prices[0]!,
          -prices[1]!,
          -prices[2]!,
        );
        // Where no contact reaches the row, the others already decide it.
        if (reach <= SUPPORT_RESOLUTION) continue;
        weigh();
        if (exchange(row)) break;
      }
    }
    order.fill(0);
    for (let row: number = 0; row < ROWS; ++row) order[row * ROWS + row] = 1;
  }

  return {
    /**
     * Find the farthest place of the total force along a level unit direction.
     *
     * The excess counts for each unit of force, so it ends lower the more the contacts brace.
     */
    reach(x: number, z: number): ILoadOutcome {
      return climb(x, z, 0, (excess, _, held) => excess * Math.max(1, held) <= SUPPORT_RESOLUTION * FINER * extent);
    },

    /**
     * Carry the whole demand. The value of the outcome is minus the part left
     * missing. The search ends with nothing missing or with a proof that something
     * must. In between, a small share of the forces that were found counts as carried,
     * since their rounding grows with them.
     */
    carry(): { readonly success: boolean; readonly outcome: ILoadOutcome } {
      const whole: number =
        Math.abs(demand[0]!) +
        Math.abs(demand[1]!) +
        Math.abs(demand[2]!) +
        Math.abs(demand[3]!);
      const outcome: ILoadOutcome = climb(0, 0, -1, (excess, value) =>
        -value <= ROUNDING * whole ||
        excess <= Math.max(ROUNDING, -SUPPORT_RESOLUTION * value));
      const success: boolean = -outcome.value <= CARRIED * Math.max(whole, outcome.held);
      if (success) settle();
      return { success, outcome };
    },

    /** The present force of each contact, as shares of the vertical demand. */
    loads(): Float64Array {
      const loads: Float64Array = new Float64Array(3 * bearings.length);
      for (let row: number = 0; row < ROWS; ++row) {
        const owner: number = owners[row]!;
        if (owner >= 0) {
          const share: number = shares[row]!;
          loads[3 * owner]! += share * forces[3 * row]!;
          loads[3 * owner + 1]! += share * forces[3 * row + 1]!;
          loads[3 * owner + 2]! += share * forces[3 * row + 2]!;
        }
      }
      return loads;
    },
  };
}

/** Binary digits of a direction, so that no contact can halve its angle more often. */
const DIGITS: number = 52;

/** Share of the sum of all forces that may be left missing. A guess: far below what a friction is known to. */
const CARRIED: number = 1e-6;

/** How much finer a place is found than two places are told apart, so that one corner is not read as two. A guess. */
const FINER: number = 1 / 64;
