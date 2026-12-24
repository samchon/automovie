import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import type { ISystem } from "./ISystem";
import { STATE } from "./STATE";
import { applyInertia } from "./applyInertia";
import { integrateSystem } from "./integrateSystem";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";

/** Share of its size within which a momentum lies along the turning. */
const ALONG: number = 1 / 1_099_511_627_776;

/**
 * Give the movement of a body under its weight alone.
 *
 * Its centre of mass runs a parabola. Its angular momentum stays, so a body that keeps its
 * shape and turns about a principal axis turns evenly. Any other is followed in time: its
 * turning is what the constant momentum gives at each attitude and shape.
 *
 * @param state The begin.
 * @param angle Error of the attitude at the end, radians.
 * @returns `null` when the turning cannot be followed: the body has no inertia about an
 *   axis, or the steps are used up.
 * @reference Dullin and Tong, Twisting Somersault, SIAM Journal on Applied Dynamical
 *   Systems 15, 2016, theorem 1, for a body that changes its shape.
 */
export function prepareFreeWay(
  body: IFlightBody,
  gravity: IAutoMovieVector3,
  state: Float64Array,
  start: number,
  end: number,
  angle: number,
): IFlightWay | null {
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  const spin: Float64Array = state.slice(10);
  const place = (second: number, out: Float64Array): void => {
    const seconds: number = second - start;
    for (const [axis, pull] of [gravity.x, gravity.y, gravity.z].entries()) {
      out[axis] = state[axis] + seconds * (state[7 + axis] + (seconds * pull) / 2);
      out[7 + axis] = state[7 + axis] + seconds * pull;
    }
  };
  body.read(start, shape);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const inertia: Float64Array = turnInertia(shape, 6, turn);
  const momentum: [number, number, number] = applyInertia(inertia, spin);
  for (let row: number = 0; row < 3; ++row) momentum[row] += turn[3 * row] * shape[12] + turn[3 * row + 1] * shape[13] + turn[3 * row + 2] * shape[14];
  const [[lx, ly, lz], [wx, wy, wz]] = [momentum, spin];
  const across: number = (wy * lz - wz * ly) ** 2 + (wz * lx - wx * lz) ** 2 + (wx * ly - wy * lx) ** 2;
  if (body.firm && across <= ALONG * ALONG * (lx * lx + ly * ly + lz * lz) * (wx * wx + wy * wy + wz * wz)) {
    const first: IAutoMovieQuaternion = { x: state[3], y: state[4], z: state[5], w: state[6] };
    return {
      start, end, knots: [],
      read: (second, out): void => {
        const seconds: number = second - start;
        const now: IAutoMovieQuaternion = Quaternion.multiply(Quaternion.fromAxisAngleVector({ x: wx * seconds, y: wy * seconds, z: wz * seconds }), first);
        place(second, out);
        out.set([now.x, now.y, now.z, now.w], 3);
        out.set(spin, 10);
      },
    };
  }

  const readTurning = (second: number, attitude: Float64Array): [number, number, number] => {
    writeAttitude(attitude[0], attitude[1], attitude[2], attitude[3], turn, 0);
    body.read(second, shape);
    const rest: readonly number[] = [0, 1, 2].map((row) =>
      momentum[row] - turn[3 * row] * shape[12] - turn[3 * row + 1] * shape[13] - turn[3 * row + 2] * shape[14]);
    return solveInertia(turnInertia(shape, 6, turn), rest);
  };
  const path: ISystem.IPath = integrateSystem({
    start, end, state: state.slice(3, 7), knots: [],
    rate: (second, attitude, out): void => {
      const [x, y, z, w] = attitude;
      const [a, b, c] = readTurning(second, attitude);
      out[0] = (a * w + b * z - c * y) / 2;
      out[1] = (b * w + c * x - a * z) / 2;
      out[2] = (c * w + a * y - b * x) / 2;
      out[3] = -(a * x + b * y + c * z) / 2;
    },
    error: (miss, seconds) => (2 * Math.sqrt(miss.reduce((sum, one) => sum + one * one, 0)) * (end - start)) / (angle * seconds),
  });
  if (!path.done) return null;
  const attitude: Float64Array = new Float64Array(4);
  return {
    start, end, knots: [],
    read: (second, out): void => {
      path.read(second, attitude);
      const size: number = Math.sqrt(attitude.reduce((sum, one) => sum + one * one, 0));
      place(second, out);
      out.set(attitude.map((one) => one / size), 3);
      out.set(readTurning(second, attitude), STATE - 3);
    },
  };
}
