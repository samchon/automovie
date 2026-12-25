import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IFlightWay } from "./IFlightWay";

/**
 * Give the movement of a body under one constant pull and one constant change of its turning.
 *
 * Its centre of mass runs a parabola, and its attitude turns evenly, faster or slower along one
 * axis. A flight, a slide, a roll, a spin and a rest are all such movements, and so is each step of a
 * body under forces that change.
 *
 * @param state The begin.
 * @param pull Metres per second squared.
 * @param twist Radians per second squared.
 * @param sway Radians per second at which the axis of its turning is itself turned. A somersault that ends
 *   turned about another axis is one even turn inside another one.
 * @param shift Metres by which the end is moved without a change of the speed at both ends.
 */
export function prepareArc({ state, start, end, pull, twist, sway = NONE, shift = NONE }: {
  readonly state: Float64Array;
  readonly start: number;
  readonly end: number;
  readonly pull: readonly [number, number, number];
  readonly twist: readonly [number, number, number];
  readonly sway?: readonly [number, number, number];
  readonly shift?: readonly [number, number, number];
}): IFlightWay {
  const first: IAutoMovieQuaternion = Quaternion.normalize({
    x: state[3],
    y: state[4],
    z: state[5],
    w: state[6],
  });
  const own: Float64Array = state.slice();
  return {
    start,
    end,
    knots: [],
    step: Infinity,
    read: (second, out): void => {
      const seconds: number = second - start;
      const share: number = end > start ? seconds / (end - start) : 0;
      const ease: number = share * share * (3 - 2 * share);
      const pace: number = end > start
        ? (6 * share * (1 - share)) / (end - start)
        : 0;
      const [turn, rate]: [number[], number[]] = [[], []];
      for (let axis: number = 0; axis < 3; ++axis) {
        out[axis] =
          own[axis] + seconds * (own[7 + axis] + (seconds * pull[axis]) / 2) + ease * shift[axis];
        out[7 + axis] = own[7 + axis] + seconds * pull[axis] + pace * shift[axis];
        const inner: number = own[10 + axis] - sway[axis];
        rate.push(inner + seconds * twist[axis]);
        turn.push(seconds * (inner + (seconds * twist[axis]) / 2));
      }
      const outer: IAutoMovieQuaternion = Quaternion.fromAxisAngleVector({
        x: seconds * sway[0],
        y: seconds * sway[1],
        z: seconds * sway[2],
      });
      const { x: a, y: b, z: c } = Quaternion.rotateVector(outer, {
        x: rate[0],
        y: rate[1],
        z: rate[2],
      });
      out[10] = a + sway[0];
      out[11] = b + sway[1];
      out[12] = c + sway[2];
      const { x, y, z, w } = Quaternion.multiply(
        outer,
        Quaternion.multiply(
          Quaternion.fromAxisAngleVector({ x: turn[0], y: turn[1], z: turn[2] }),
          first,
        ),
      );
      out[3] = x;
      out[4] = y;
      out[5] = z;
      out[6] = w;
    },
  };
}

/** Neither a shift nor a sway. */
const NONE: readonly [number, number, number] = [0, 0, 0];
