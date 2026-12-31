import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightBody } from "../free-flight/IFlightBody";
import { applyInertia } from "../free-flight/applyInertia";
import { turnInertia } from "../free-flight/turnInertia";
import { FRAME } from "../influence/FRAME";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { carryBound } from "../influence/carryBound";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { readMoveFrame } from "../influence/readMoveFrame";
import { readPoint } from "../influence/readPoint";
import { restBound } from "../influence/restBound";
import type { IBodyMass } from "./IBodyMass";
import { readSpeed } from "./readSpeed";
import { standsWithin } from "./standsWithin";

/**
 * Tell the mass of a body whose links move against each other by known movements.
 *
 * Centre, inertia and the angular momentum that the links have against each other are summed at
 * the asked second itself, so nothing is lost between two entries of a table. The six unknown
 * speeds of the body stay the only ones, because what a known movement needs is given to it from
 * inside the body.
 *
 * @param mass Kilograms of all links, above 0.
 * @param even Inertia that counts all the time because the links tell none about some axis, or `null`.
 * @param interval Seconds of the request. Before it everything stands as at its begin. At its end
 *   the movement before that second counts, because nothing is asked behind it.
 * @reference [Simbody](https://github.com/simbody/simbody): a prescribed movement takes its
 *   coordinate out of the unknowns, and its momentum stays in the equations of the others.
 */
export function moveShape({ parts, mass, even, interval }: {
  readonly parts: readonly IPart[];
  readonly mass: number;
  readonly even: Float64Array | null;
  readonly interval: IAutoMovieMotionInterval;
}): IFlightBody {
  function write(second: number, out: Float64Array): void {
    const frames: readonly Float64Array[] = parts.map(({ frame, move }) => {
      if (!move) return frame;
      const own: Float64Array = new Float64Array(FRAME);
      readMoveFrame(
        move,
        Math.max(interval.start, second),
        own,
        0,
        second < interval.end ? "right" : "left",
      );
      return own;
    });
    const places: readonly (readonly number[])[] = parts.map(
      ({ centre }, part) => readPoint(frames[part], 0, centre),
    );
    const speeds: readonly (readonly number[])[] = places.map((place, part) =>
      readSpeed(frames[part], place),
    );
    out.fill(0, 0, 15);
    for (const [part, { mass: own }] of parts.entries())
      for (let axis: number = 0; axis < 3; ++axis) {
        out[axis] += (own * places[part][axis]) / mass;
        out[3 + axis] += (own * speeds[part][axis]) / mass;
      }
    for (const [part, { mass: own, inertia }] of parts.entries()) {
      const frame: Float64Array = frames[part];
      const [x, y, z]: readonly number[] = places[part].map(
        (value, axis) => value - out[axis],
      );
      const [u, v, w]: readonly number[] = speeds[part].map(
        (value, axis) => value - out[3 + axis],
      );
      const turned: Float64Array = turnInertia(
        inertia,
        0,
        frame.subarray(3, 12),
      );
      const moved: readonly number[] = [
        y * y + z * z,
        z * z + x * x,
        x * x + y * y,
        -y * z,
        -z * x,
        -x * y,
      ];
      if (!even)
        for (let k: number = 0; k < 6; ++k)
        out[6 +
        k] += turned[k] + own * moved[k];
      const spin: readonly number[] = applyInertia(
        turned,
        frame.subarray(15, FRAME),
      );
      for (
        const [axis, value] of
        [y * w - z * v, z * u - x * w, x * v - y * u].entries()
      )
        out[12 +
        axis] +=
        spin[axis] + own * value;
    }
    if (even) out.set(even, 6);
  }

  // One step reads the same second many times.
  let last: number | undefined;
  const known: Float64Array = new Float64Array(15);
  const seconds: readonly number[] = [
    ...new Set(parts.flatMap(({ move }) => listFrameSeconds(move, interval.start, interval.end))),
  ].sort((a, b) => a - b);
  return {
    firm: false,
    stands: (start, end) =>
      parts.every(({ move }) => standsWithin(move, start, end)),
    seconds,
    boundCentre: (from, to) => {
      let [speed, acceleration]: [number, number] = [0, 0];
      // Before the request everything stands.
      const begin: number = Math.max(from, interval.start);
      if (begin < to)
        for (const { mass: own, centre, move } of parts) {
          if (!move) continue;
          const share: number = upperDiv(own, mass);
          const bound: IFrameBound = carryBound(boundMove(move, begin, to), restBound(centre));
          speed = upperSum(speed, upperProduct(share, bound.speed));
          acceleration = upperSum(acceleration, upperProduct(share, bound.acceleration));
        }
      return { speed, acceleration };
    },
    read: (second, out): void => {
      if (second !== last) write(second, known);
      last = second;
      out.set(known);
    },
  };
}

/** One link of a rigid body with its mass in its own axes. */
interface IPart extends IBodyMass {
  /** Where it stands in the axes of the body. */
  readonly frame: Float64Array;

  /** Its movement there, or `null` when it stands. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove | null;
}
