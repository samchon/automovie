import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import type { ISystem } from "./ISystem";
import { STATE } from "./STATE";
import { integrateSystem } from "./integrateSystem";
import { solveDense } from "./solveDense";
import { turnInertia } from "./turnInertia";

/**
 * Follow a body under forces that depend on its place and its speed.
 *
 * What is followed is its momentum with that of the fluid that moves along, and not its
 * speed. The six speeds follow from one system in each reading. So neither an acceleration
 * nor a change of that fluid occurs, and a body lighter than its fluid is no other case.
 *
 * @param mass Kilograms.
 * @param distance Error of the place at the end, metres.
 * @param angle Error of the attitude at the end, radians.
 * @param stops Longest step from a state, or 0 to end there. Absent, any.
 * @returns `null` when the steps are used up or a mass is singular.
 * @reference Kanso, Marsden, Rowley and Melli-Huber, Locomotion of Articulated Bodies in a
 *   Perfect Fluid, Journal of Nonlinear Science 15, 2005.
 */
export function prepareForcedWay(
  body: IFlightBody,
  mass: number,
  gravity: IAutoMovieVector3,
  outside: AutoMoviePhysicsInfluencePreparing.IReader,
  state: Float64Array,
  start: number,
  end: number,
  distance: number,
  angle: number,
  stops?: (second: number, state: Float64Array, force: Float64Array) => number,
): IFlightWay | null {
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  const matrix: Float64Array = new Float64Array(36);
  const driven: Float64Array = new Float64Array(6);
  const force: Float64Array = new Float64Array(6);
  const root: Float64Array = new Float64Array(STATE);
  const lever: Float64Array = new Float64Array(6);
  let lightest: number = 0;

  /** Place the root, the lever to the centre of mass and its rate, and the whole mass. */
  function weigh(
    second: number,
    attitude: ArrayLike<number>,
    at: number,
  ): Float64Array {
    const size: number = Math.sqrt(
      attitude[at] ** 2 + attitude[at + 1] ** 2 + attitude[at + 2] ** 2 + attitude[at + 3] ** 2,
    );
    for (let k: number = 0; k < 4; ++k) root[3 + k] = attitude[at + k] / size;
    writeAttitude(root[3], root[4], root[5], root[6], turn, 0);
    body.read(second, shape);
    const inner: Float64Array = new Float64Array(3);
    for (let row: number = 0; row < 3; ++row)
      for (let k: number = 0; k < 3; ++k) {
        lever[row] = (k === 0 ? 0 : lever[row]) + turn[3 * row + k] * shape[k];
        lever[3 +
          row] =
          (k === 0 ? 0 : lever[3 + row]) + turn[3 * row +
          k] * shape[3 +
          k];
        inner[row] += turn[3 * row + k] * shape[12 + k];
      }
    return inner;
  }
  function gather(second: number): void {
    outside.carried(second, root, matrix);
    outside.driven(second, root, driven);
    const [x, y, z] = lever;
    const [xx, yy, zz, yz, zx, xy] = turnInertia(shape, 6, turn);
    lightest = Math.min(xx, yy, zz);
    const far: number = x * x + y * y + z * z;
    const own: readonly number[] = [
      1,
      0,
      0,
      0,
      z,
      -y,
      0,
      1,
      0,
      -z,
      0,
      x,
      0,
      0,
      1,
      y,
      -x,
      0,
      0,
      -z,
      y,
      far - x * x,
      -x * y,
      -x * z,
      z,
      0,
      -x,
      -x * y,
      far - y * y,
      -y * z,
      -y,
      x,
      0,
      -x * z,
      -y * z,
      far - z * z,
    ];
    for (let k: number = 0; k < 36; ++k) matrix[k] += mass * own[k];
    for (
      const [k, value] of
      [[21, xx], [28, yy], [35, zz], [29, yz], [34, yz], [23, zx], [33, zx], [22, xy], [27, xy]] as const
    )
      matrix[k] +=
      value;
  }
  /** What of the momentum about the root does not come from the speeds of the root. */
  function rest(inner: Float64Array): Float64Array {
    const [x, y, z, dx, dy, dz] = lever;
    return Float64Array.of(
      mass * dx + driven[0],
      mass * dy + driven[1],
      mass * dz + driven[2],
      mass * (y * dz - z * dy) + inner[0] + driven[3],
      mass * (z * dx - x * dz) + inner[1] + driven[4],
      mass * (x * dy - y * dx) + inner[2] + driven[5],
    );
  }
  /** Read the state of the root from what is followed. The angular momentum is about the begin. */
  function read(second: number, own: Float64Array): void {
    const inner: Float64Array = weigh(second, own, 3);
    root.set(own.subarray(0, 3), 0);
    root.fill(0, 7);
    gather(second);
    const still: Float64Array = rest(inner);
    const [x, y, z]: [number, number, number] = [
      own[0] - origin[0],
      own[1] - origin[1],
      own[2] - origin[2],
    ];
    const [px, py, pz]: [number, number, number] = [own[7], own[8], own[9]];
    const speeds: Float64Array = solveDense(
      matrix,
      Float64Array.of(
        px - still[0],
        py - still[1],
        pz - still[2],
        own[10] - (y * pz - z * py) - still[3],
        own[11] - (z * px - x * pz) - still[4],
        own[12] - (x * py - y * px) - still[5],
      ),
    );
    root.set(speeds, 7);
  }

  // The begin: the root from the centre of mass, and its momentum.
  const inner: Float64Array = weigh(start, state, 3);
  const [wx, wy, wz]: [number, number, number] = [
    state[10],
    state[11],
    state[12],
  ];
  const [cx, cy, cz, dx, dy, dz] = lever;
  const origin: readonly number[] = [
    state[0] - cx,
    state[1] - cy,
    state[2] - cz,
  ];
  root.set(origin, 0);
  root.fill(0, 7);
  gather(start);
  const speeds: readonly number[] = [
    state[7] - dx - (wy * cz - wz * cy),
    state[8] - dy - (wz * cx - wx * cz),
    state[9] - dz - (wx * cy - wy * cx),
    wx,
    wy,
    wz,
  ];
  const first: Float64Array = rest(inner).map(
    (value, row) => value + speeds.reduce((sum, one, column) => sum + matrix[6 * row + column] * one, 0),
  );

  const span: number = end - start;
  const path: ISystem.IPath = integrateSystem({
    start, end, knots: outside.jumps, state: Float64Array.of(...origin, ...root.subarray(3, 7), ...first),
    rate: (second, own, out): void => {
      read(second, own);
      outside.read(second, root, force);
      const [, , , x, y, z, w, vx, vy, vz, a, b, c] = root;
      const [px, py, pz]: [number, number, number] = [own[0] - origin[0], own[1] - origin[1], own[2] - origin[2]];
      const [gx, gy, gz]: [number, number, number] = [mass * gravity.x, mass * gravity.y, mass * gravity.z];
      const [fx, fy, fz]: [number, number, number] = [force[0] + gx, force[1] + gy, force[2] + gz];
      out[0] = vx;
      out[1] = vy;
      out[2] = vz;
      out[3] = (a * w + b * z - c * y) / 2;
      out[4] = (b * w + c * x - a * z) / 2;
      out[5] = (c * w + a * y - b * x) / 2;
      out[6] = -(a * x + b * y + c * z) / 2;
      out[7] = fx;
      out[8] = fy;
      out[9] = fz;
      out[10] = force[3] + py * fz - pz * fy + lever[1] * gz - lever[2] * gy;
      out[11] = force[4] + pz * fx - px * fz + lever[2] * gx - lever[0] * gz;
      out[12] = force[5] + px * fy - py * fx + lever[0] * gy - lever[1] * gx;
    },
    error: (miss, seconds): number => {
      const size = (at: number, count: number): number => Math.sqrt(miss.subarray(at, at + count).reduce((
        sum,
        one,
      ) => sum + one * one, 0));
      // An error of a momentum shifts the place over all of the time that is left.
      return Math.max(size(0, 3) / distance, (2 * size(3, 4)) / angle, (size(7, 3) * span) / (mass * distance), (size(10, 3) * span) / (lightest * angle)) * (span / seconds);
    },
    ...(stops ? {
      limit: (second: number, own: Float64Array): number => {
        const out: Float64Array = new Float64Array(STATE);
        write(second, own, out);
        return stops(second, out, force);
      },
    } : {}),
  });
  function write(second: number, own: Float64Array, out: Float64Array): void {
    read(second, own);
    const [x, y, z, ex, ey, ez] = lever;
    const [a, b, c]: [number, number, number] = [root[10], root[11], root[12]];
    out.set([
      root[0] + x,
      root[1] + y,
      root[2] + z,
      root[3],
      root[4],
      root[5],
      root[6],
      root[7] + ex + b * z - c * y,
      root[8] + ey + c * x - a * z,
      root[9] + ez + a * y - b * x,
      a,
      b,
      c,
    ]);
  }
  if (!path.done) return null;
  const own: Float64Array = new Float64Array(STATE);
  return {
    start,
    end: path.end,
    knots: outside.jumps.filter((second) => second > start && second < path.end),
    read: (second, out): void => {
      path.read(second, own);
      write(second, own, out);
    },
  };
}
