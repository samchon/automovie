import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { prepareArc } from "./prepareArc";
import { readCarrierPull } from "./readCarrierPull";
import { readPassing } from "./readPassing";
import { readPull } from "./readPull";
import { tellStiff } from "./tellStiff";

/**
 * Move a body for one step through the solids that slow it, or tell that one of them holds it.
 *
 * Each pushes against the speed of the centre of mass through it with its whole resistance, at that centre. Its
 * direction is that in the middle of the step. So the turning goes on, and the step ends where the body comes to a
 * stop. Those against which it stands hold it together, as long as what else pulls it against them is no more than
 * their resistances add up to. A solid that gains speed pulls it by its own mass.
 *
 * @param passed Numbers of the solids that it overlaps.
 * @param still Speed against them below which it stands, metres per second.
 * @returns The movement, or the number of the solid that holds it most.
 */
export function slowFlight(
  given: IFlightCase,
  passed: ReadonlySet<number>,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
): IFlightWay | number {
  const { report, mass, solids, sway, fineness = 1 } = given;
  const { length, pull, twist, stiffError } = readPull(
    given,
    state,
    start,
    Math.min(fineness * PICTURE, end - start),
  );
  let own: readonly number[] = pull;
  const to: number = start + length;
  // Each stop depends on the total pull, so the relative velocities are kept.
  const moving: IPassed[] = [];
  let [holder, most, holds]: [number, number, number] = [-1, -1, 0];
  let standing: readonly number[] = [0, 0, 0];
  for (const solid of passed) {
    const { place, attitude, resists } = solids[solid];
    const move: IPassed["move"] = { place, attitude };
    const speed: readonly number[] = readPassing(move, start, state);
    const pace: number = size(speed);
    const slows: number = resists! / mass;
    if (pace <= still) {
      holds += slows;
      if (slows > most) [holder, most, standing] = [solid, slows, speed];
      continue;
    }
    own = own.map((one, axis) => one - (slows * speed[axis]) / pace);
    const carrier = readCarrierPull(given, move, start, to);
    moving.push({ move, speed, pace, slows, gain: carrier?.gain, jerk: carrier?.jerk });
  }
  /** The first second at which a resistance has used up the speed against its solid, or the end of the step. */
  const stopOf = (by: readonly number[]): number => {
    let until: number = to;
    for (const { speed, pace, gain, jerk } of moving) {
      // A stop is relative to the material, so its gain in speed counts here as it does in a hold.
      const loss: number = -((by[0] - (gain?.[0] ?? 0)) * speed[0] + (by[1] - (gain?.[1] ?? 0)) * speed[1] +
        (by[2] - (gain?.[2] ?? 0)) * speed[2]) / pace;
      // Along the original direction the relative speed is pace - loss t - jerkAlong t²/2.
      const along: number = jerk ? (jerk[0] * speed[0] + jerk[1] * speed[1] + jerk[2] * speed[2]) / pace : 0;
      if (along === 0) {
        if (loss > 0) until = Math.min(until, start + pace / loss);
      } else {
        const square: number = loss * loss + 2 * along * pace;
        if (square >= 0 && (loss > 0 || along > 0)) {
          const root: number = Math.sqrt(square);
          until = Math.min(until, start + (loss >= 0 ? 2 * pace / (loss + root) : (root - loss) / along));
        }
      }
    }
    return until;
  };
  if (holder >= 0) {
    const next: Float64Array = state.slice();
    for (let axis: number = 0; axis < 3; ++axis)
      next[axis] += length * state[7 + axis];
    // A speed that jumps at the end belongs to what comes behind it.
    const later: readonly number[] = readPassing(
      solids[holder],
      AutoMovieGeometryMath.adjacentFloat64(to, false),
      next,
    );
    const gains: readonly number[] = standing.map((one, axis) => (one - later[axis]) / length);
    const rest: readonly number[] = own.map((one, axis) => one - gains[axis]);
    const drawn: number = size(rest);
    if (drawn <= holds) return holder;
    own = rest.map((one, axis) => gains[axis] + one * (1 - holds / drawn));
  } else if (moving.length > 0) {
    // On a bent way the resistance turns with the speed. That of the middle of the step leaves an error of its cube.
    const until: number = stopOf(own);
    const next: Float64Array = new Float64Array(STATE);
    prepareArc({ state, start, end: until, pull: [own[0], own[1], own[2]], twist, sway }).read(until, next);
    let middle: readonly number[] = pull;
    for (const { move, speed, pace, slows } of moving) {
      const later: readonly number[] = readPassing(move, AutoMovieGeometryMath.adjacentFloat64(until, false), next);
      const both: readonly number[] = speed.map((one, axis) => one + later[axis]);
      const whole: number = size(both);
      middle = middle.map((one, axis) => one - slows * (whole > 0 ? both[axis] / whole : speed[axis] / pace));
    }
    own = middle;
  }
  tellStiff(report, start, length, stiffError);
  return prepareArc({
    state,
    start,
    end: stopOf(own),
    pull: [own[0], own[1], own[2]],
    twist,
    sway,
  });
}

function size(one: readonly number[]): number {
  return Math.sqrt(one.reduce((sum, value) => sum + value * value, 0));
}

/** A solid that the body moves through. */
interface IPassed {
  /** Acceleration at the beginning and its constant rate on this piece. */
  readonly gain: readonly [number, number, number] | undefined;
  readonly jerk: readonly [number, number, number] | null | undefined;

  readonly move: Pick<AutoMoviePhysicsFlight.ISolid, "place" | "attitude">;

  /** Speed of the centre of mass through it, metres per second, and its size. */
  readonly speed: readonly number[];
  readonly pace: number;

  /** Metres per second squared by which its resistance slows the body. */
  readonly slows: number;
}
