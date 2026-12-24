import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import type { ISystem } from "./ISystem";
import { applyInertia } from "./applyInertia";
import { integrateSystem } from "./integrateSystem";
import { measureStretch } from "./measureStretch";
import { solveDense } from "./solveDense";
import { solveInertia } from "./solveInertia";
import { turnInertia } from "./turnInertia";

/** Greatest number of Newton steps. Forty foldings of a body needed 4 to 7. */
const STEPS: number = 15;

/** Seconds of the time at which the mean of a shape is taken. */
const SAMPLES: number = 32;

/** Greatest number of halvings of one step. Below, its direction is no way down. */
const HALVINGS: number = 6;

/** Shares of the first guess by which further begins lie beside it. */
const ASIDE: readonly number[] = [1 / 4, 1 / 2, 1];

/**
 * Find the turning with which a body leaves so that it has an attitude at a second.
 *
 * In the air the angular momentum stays, whatever the body does with its parts. So the
 * three numbers of it are all that is open, for any change of its shape. With the wanted
 * turn taken as even, its mean gives the first guess, which is exact about a principal
 * axis. Newton then uses how the attitude at the end follows from the momentum, which is
 * followed in time beside it.
 *
 * Where this fails, the shape is held at its mean and its change brought in by quarters, and
 * then other begins around the first guess are tried.
 *
 * A body that is not turned about a principal axis sways, so what it turns about the wanted
 * axis is no whole number of turns more than the shortest one. Two things tell the number
 * then: that sum misses it by less than half a turn, and the quaternion comes to the wanted
 * attitude with the sign of that number, which no swaying changes.
 *
 * @param angle Error of the attitude at the end, radians.
 * @returns Radians per second in the world, and how many times as much a small error of them
 *   shifts the attitude at the end as it does for an even turn. When none brings it there,
 *   the one that comes nearest, and that is told.
 * @reference Dullin and Tong, Twisting Somersault, SIAM Journal on Applied Dynamical
 *   Systems 15, 2016, theorem 1, for the law of the attitude under a constant momentum.
 */
export function solveTurn(
  report: IFindingReport,
  body: IFlightBody,
  attitude: IAutoMovieQuaternion,
  start: number,
  { statement, second: end, turns }: AutoMoviePhysicsFlight.IWishAttitude,
  target: IAutoMovieQuaternion,
  angle: number,
): { readonly turning: readonly [number, number, number]; readonly sensitivity: number | null } {
  const seconds: number = end - start;
  const short: IAutoMovieVector3 = Rotation.rotationVectorLog(
    Quaternion.multiply(target, Quaternion.inverse(attitude)),
  );
  const total: IAutoMovieVector3 = turns
    ? Vector.addScaled(short, turns.axis, 2 * Math.PI * turns.count)
    : short;
  const far: number = Vector.length(total);
  const axis: IAutoMovieVector3 = turns
    ? turns.axis
    : far === 0
      ? total
      : Vector.scale(total, 1 / far);
  const wanted: number = Vector.dot(total, axis);
  // After an odd number of whole turns a quaternion has the other sign.
  const lifted: IAutoMovieQuaternion = Quaternion.multiply(
    Quaternion.fromAxisAngleVector(short),
    attitude,
  );
  const side: number = (turns?.count ?? 0) % 2 === 0 ? 1 : -1;

  const own: Float64Array = new Float64Array(15);
  const mean: Float64Array = new Float64Array(6);
  for (let sample: number = 0; sample <= SAMPLES; ++sample) {
    body.read(start + (seconds * sample) / SAMPLES, own);
    for (let k: number = 0; k < 6; ++k) mean[k] += own[6 + k] / (SAMPLES + 1);
  }
  /** Read inertia (from 6 on) and inner momentum (from 12 on) with a share of the change. */
  const read = (second: number, share: number): void => {
    body.read(second, own);
    for (let k: number = 0; k < 6; ++k)
      own[6 +
      k] = mean[k] + share * (own[6 +
      k] -
      mean[k]);
    for (let k: number = 12; k < 15; ++k) own[k] *= share;
  };
  const turn: Float64Array = new Float64Array(9);
  const state: Float64Array = new Float64Array(14);
  state.set([attitude.x, attitude.y, attitude.z, attitude.w]);

  function follow(
    momentum: readonly [number, number, number],
    share: number,
  ): ITry | null {
    const [lx, ly, lz] = momentum;
    const path: ISystem.IPath = integrateSystem({
      start, end, state, knots: [],
      rate: (second, now, out): void => {
        const [x, y, z, w] = now;
        writeAttitude(x, y, z, w, turn, 0);
        read(second, share);
        const inertia: Float64Array = turnInertia(own, 6, turn);
        const [a, b, c] = solveInertia(inertia, [0, 1, 2].map((row) =>
          momentum[row] - turn[3 * row] * own[12] - turn[3 * row + 1] * own[13] - turn[3 * row + 2] * own[14]));
        out[0] = (a * w + b * z - c * y) / 2;
        out[1] = (b * w + c * x - a * z) / 2;
        out[2] = (c * w + a * y - b * x) / 2;
        out[3] = -(a * x + b * y + c * z) / 2;
        // A turned body turns its inertia along, which the momentum does not follow.
        for (let column: number = 0; column < 3; ++column) {
          const [p, q, r]: [number, number, number] = [now[4 + column], now[7 + column], now[10 + column]];
          const [u, v, s] = solveInertia(inertia, [
            (column === 0 ? 1 : 0) + ly * r - lz * q, (column === 1 ? 1 : 0) + lz * p - lx * r, (column === 2 ? 1 : 0) + lx * q - ly * p,
          ]);
          out[4 + column] = u;
          out[7 + column] = v;
          out[10 + column] = s;
        }
        out[13] = a * axis.x + b * axis.y + c * axis.z;
      },
      error: (miss, length) => (2 * Math.sqrt(miss.subarray(0, 4).reduce((
        sum,
        one,
      ) => sum + one * one, 0)) * seconds) / (angle * length),
    });
    if (!path.done) return null;
    const last: Float64Array = new Float64Array(14);
    path.read(end, last);
    const reached: IAutoMovieQuaternion = Quaternion.normalize({
      x: last[0],
      y: last[1],
      z: last[2],
      w: last[3],
    });
    const rest: IAutoMovieVector3 = Rotation.rotationVectorLog(
      Quaternion.multiply(target, Quaternion.inverse(reached)),
    );
    const sign: number = side *
      (reached.x * lifted.x +
      reached.y * lifted.y +
      reached.z * lifted.z +
      reached.w * lifted.w);
    return {
      momentum,
      rest,
      miss: Vector.length(rest),
      change: last.slice(4, 13),
      turned: last[13],
      even: sign > 0,
    };
  }

  /** The momentum with which the wanted turn is even in the mean. */
  function guess(share: number): readonly [number, number, number] {
    const matrix: Float64Array = new Float64Array(9);
    const right: Float64Array = Float64Array.of(
      total.x / seconds,
      total.y / seconds,
      total.z / seconds,
    );
    for (let sample: number = 0; sample < SAMPLES; ++sample) {
      const part: number = (sample + 1 / 2) / SAMPLES;
      const { x, y, z, w } = Quaternion.multiply(
        Quaternion.fromAxisAngleVector(Vector.scale(total, part)),
        attitude,
      );
      writeAttitude(x, y, z, w, turn, 0);
      read(start + part * seconds, share);
      const inertia: Float64Array = turnInertia(own, 6, turn);
      const inner: readonly number[] = [0, 1, 2].map(
        (row) => turn[3 * row] * own[12] + turn[3 * row + 1] * own[13] + turn[3 * row + 2] * own[14],
      );
      const still: readonly number[] = solveInertia(inertia, inner);
      for (let column: number = 0; column < 3; ++column) {
        right[column] += still[column] / SAMPLES;
        const one: readonly number[] = solveInertia(
          inertia,
          [0, 1, 2].map((row) => (row === column ? 1 : 0)),
        );
        for (let row: number = 0; row < 3; ++row)
          matrix[3 * row +
          column] += one[row] / SAMPLES;
      }
    }
    const [x, y, z] = solveDense(matrix, right);
    return [x, y, z];
  }

  const best: { reached: ITry | null } = { reached: null };
  /** Bring the miss to 0 from a momentum on. */
  function solve(
    first: readonly [number, number, number],
    share: number,
  ): ITry | null {
    let now: ITry | null = follow(first, share);
    for (let step: number = 0; now && now.miss > angle && step < STEPS; ++step) {
      const move: Float64Array = solveDense(now.change, [
        now.rest.x,
        now.rest.y,
        now.rest.z,
      ]);
      let next: ITry | null = null;
      for (
        let halving: number = 0, part: number = 1;
        halving <= HALVINGS;
        ++halving, part /= 2
      ) {
        next =
          follow([now.momentum[0] + part * move[0], now.momentum[1] + part * move[1], now.momentum[2] + part * move[2]], share);
        if (next && next.miss < now.miss) break;
        next = null;
      }
      if (!next) break;
      now = next;
    }
    if (now && share === 1 && (!best.reached ||
      now.miss < best.reached.miss))
      best.reached = now;
    return now && now.miss <= angle && now.even && Math.abs(now.turned - wanted) < Math.PI
      ? now
      : null;
  }

  const first: readonly [number, number, number] = guess(1);
  let found: ITry | null = solve(first, 1);
  if (!found && !body.firm) {
    let share: number = 0;
    for (
      found = solve(guess(0), 0);
      found && share < 1;
      found = solve(found.momentum, share)
    )
      share += 1 / 4;
  }
  const size: number = Math.sqrt(first[0] ** 2 + first[1] ** 2 + first[2] ** 2);
  for (const share of ASIDE)
    for (let corner: number = 0; corner < 27 && !found; ++corner) {
      const way: readonly number[] = [
        Math.floor(corner / 9) - 1,
        (Math.floor(corner / 3) % 3) - 1,
        (corner % 3) - 1,
      ];
      const length: number = Math.sqrt(
        way.reduce((sum, one) => sum + one * one, 0),
      );
      if (length > 0)
        found =
          solve([0, 1, 2].map((k) => first[k] + (share * size * way[k]) / length) as [number, number, number], 1);
    }
  if (!found) {
    const { reached } = best;
    const [left, turned]: [number, number] = reached
      ? [Math3.degrees(reached.miss), reached.turned / (2 * Math.PI)]
      : [Math3.degrees(far), 0];
    report.tell(
      "undecided",
      [statement, left, turned],
      `an attitude within ${Math3.degrees(angle)} degrees after ${wanted / (2 * Math.PI)} turns`,
      `No turning was found that brings the body to the attitude of statement ${statement}. The best one misses it by ${left} degrees after ${turned} turns.`,
      "Turn it about the axis of its greatest or its least inertia, about which a full turn is steady, or by less than half a turn.",
      [statement],
    );
    if (!reached)
      return { turning: [total.x / seconds, total.y / seconds, total.z / seconds], sensitivity: null };
    found = reached;
  }
  writeAttitude(attitude.x, attitude.y, attitude.z, attitude.w, turn, 0);
  read(start, 1);
  const { momentum: [lx, ly, lz], change } = found;
  const inertia: Float64Array = turnInertia(own, 6, turn);
  // The end follows the momentum by `change`, and the momentum follows the turning by the inertia.
  const follows: Float64Array = new Float64Array(9);
  for (let column: number = 0; column < 3; ++column) {
    const one: readonly number[] = applyInertia(
      inertia,
      [0, 1, 2].map((row) => (row === column ? 1 : 0)),
    );
    for (let row: number = 0; row < 3; ++row)
      follows[3 * row +
        column] =
        (change[3 *
        row] * one[0] +
        change[3 * row +
        1] * one[1] +
        change[3 * row +
        2] * one[2]) / seconds;
  }
  return {
    sensitivity: measureStretch(follows),
    turning: solveInertia(inertia, [lx, ly, lz].map((one, row) =>
      one - turn[3 * row] * own[12] - turn[3 * row + 1] * own[13] - turn[3 * row + 2] * own[14])),
  };
}

/** What a momentum leads to. */
interface ITry {
  /** Momentum about the centre of mass, constant over the flight. */
  readonly momentum: readonly [number, number, number];

  /** Turn that is left at the end, and its size in radians. */
  readonly rest: IAutoMovieVector3;
  readonly miss: number;

  /** How the attitude at the end follows the momentum, row by row. */
  readonly change: Float64Array;

  /** Radians that it turned about the wanted axis. */
  readonly turned: number;

  /** Whether the number of its whole turns is even or odd as that of the wanted ones. */
  readonly even: boolean;
}
