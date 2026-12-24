import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ILoadOutcome } from "./ILoadOutcome";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { farthestForce } from "./farthestForce";

/** Total force, and the moment about it. */
const ROWS: number = 4;

/** Rounding of a few hundred four-term updates, below which a share is zero. */
const ROUNDING: number = 256 * Number.EPSILON;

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
  const signs: number[] = Array.from(demand, (part) => (part < 0 ? -1 : 1));
  for (let row: number = 0; row < ROWS; ++row) {
    shares[row] = Math.abs(demand[row]!);
    order[row * ROWS + row] = 1;
  }
  /** What a unit of each basic force adds to the rows. */
  let columns: readonly (readonly number[])[] = signs.map((sign, row) =>
    signs.map((_, i) => (i === row ? sign : 0)),
  );
  // Neighbouring forces of one cone are nearly parallel, and an inverse that is
  // updated with every exchange loses the balance and the plane of such a basis.
  // Both are solved from the columns themselves instead.
  /** Express a column in the basic forces. */
  let express: (column: readonly number[]) => number[] = (column) =>
    column.map((part, i) => part * signs[i]!);
  /** Find the row prices that give each basic force a worth. */
  let price: (worths: readonly number[]) => number[] = express;

  // The entering force: its contact, its column, its place and its trade against the basis.
  let entering: number = -1;
  let force: Float64Array = new Float64Array(3);
  let trial: Float64Array = new Float64Array(3);
  let column: readonly number[] = [];
  let trade: readonly number[] = [];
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
    column =
      [x, y, z, (momentX * push.x + momentY * push.y + momentZ * push.z) / extent];
    place[0] = momentZ;
    place[1] = -momentX;
    trade = express(column);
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
    const next: readonly (readonly number[])[] =
      columns.map((own, row) => (row === leaving ? column : own));
    const pair = Math3.prepareLinearSystemPair(
      column.map((_, i) => next.map((own) => own[i]!)),
    );
    if (!pair) return false;
    columns = next;
    express = pair.solve;
    price = pair.solveTransposed;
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
    forces.set(force, 3 * leaving);
    places.set(place, 2 * leaving);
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
      const worths: number[] = [];
      for (let row: number = 0; row < ROWS; ++row) {
        const placeX: number = places[2 * row]!;
        const placeZ: number = places[2 * row + 1]!;
        const worth: number = owners[row]! < 0
          ? missing
          : toX * placeX + toZ * placeZ;
        worths.push(worth);
        value += worth * shares[row]!;
        held += shares[row]!;
        x += shares[row]! * placeX;
        z += shares[row]! * placeZ;
      }
      const prices: readonly number[] = price(worths);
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
        const prices: readonly number[] = price(
          signs.map((_, i) => (i === row ? sign : 0)),
        );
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
      const whole: number = demand.reduce((sum, part) => sum + Math.abs(part), 0);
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
      for (const [row, owner] of owners.entries())
        if (owner >= 0)
          for (let i: number = 0; i < 3; ++i)
            loads[3 * owner + i]! += shares[row]! * forces[3 * row + i]!;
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
