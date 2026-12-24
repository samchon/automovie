import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import type { ITangent } from "./ITangent";
import { STATE } from "./STATE";
import { prepareForcedWay } from "./prepareForcedWay";
import { solveDense } from "./solveDense";
import { solveShot } from "./solveShot";
import { writeRoot } from "./writeRoot";

/**
 * A trial step shifts the end by about this many times the error of one flight, so that the
 * measured change is right to about a hundredth.
 */
const TRIAL: number = 100;

/** Greatest number of times that are tried. */
const TIMES: number = 12;

/** Share of the time within which the slowest begin is found. Its speed is then right to a millionth. */
const SLOWEST: number = 1 / 1024;

/**
 * Prepare how a begin is found under forces that depend on place and speed.
 *
 * The begin without them is the first guess. It is corrected by what the flights do.
 */
export function aimForced(given: IFlightCase, { begins, launch, open, place, attitude }: IQuestion): {
  /** Follow the flight of a begin over a time, or `null` when it cannot be followed. */
  readonly fly: (values: Float64Array, time: number) => IFlightWay | null;

  /** Find the begin for a time, from other numbers on. */
  readonly solve: (
    time: number,
    first: Float64Array,
  ) => ReturnType<typeof solveShot>;

  /** Find the time at which something of the begin is 0. */
  readonly fit: (
    wish: "slowest" | ((values: Float64Array, way: IFlightWay) => number), time: number, first: Float64Array,
  ) => { readonly type: "met" | "loose" | "spent"; readonly time: number; readonly values: Float64Array; readonly miss: number };
} {
  const { body, mass, gravity, outside, distance, angle } = given;
  const tangent: ITangent = { matrix: null };
  const columns: readonly number[] = [
    ...(open[0] ? [0, 1, 2] : []),
    ...(open[1] ? [3, 4, 5] : []),
  ];
  const root: Float64Array = new Float64Array(STATE);
  const fly = (values: Float64Array, time: number): IFlightWay | null =>
    prepareForcedWay(
      body,
      mass,
      gravity,
      outside!,
      launch(values),
      begins,
      Math.max(begins + time, attitude?.second ?? 0),
      distance,
      angle,
    );
  const read = (way: IFlightWay, second: number): Float64Array => {
    way.read(second, root);
    return writeRoot(body, second, root, 1);
  };

  const solve = (
    time: number,
    first: Float64Array,
  ): ReturnType<typeof solveShot> => {
    const evaluate = (part: Float64Array): Float64Array | null => {
      const values: Float64Array = first.slice();
      for (const [index, column] of columns.entries())
        values[column] =
        part[index];
      const way: IFlightWay | null = fly(values, time);
      if (!way) return null;
      const misses: number[] = [];
      if (place) {
        const at: Float64Array = new Float64Array(3);
        Cubic.readStagedCurve(place, begins + time, "left", at);
        const own: Float64Array = read(way, begins + time);
        for (let axis: number = 0; axis < 3; ++axis)
          misses.push((own[axis] - at[axis]) / distance);
      }
      if (attitude) {
        const own: Float64Array = read(way, attitude.second);
        const { x, y, z } = Rotation.rotationVectorLog(
          Quaternion.multiply(
            attitude.target,
            Quaternion.inverse({ x: own[3], y: own[4], z: own[5], w: own[6] }),
          ),
        );
        misses.push(-x / angle, -y / angle, -z / angle);
      }
      return Float64Array.from(misses);
    };
    const found = solveShot(
      evaluate,
      Float64Array.from(columns, (column) => first[column]),
      Float64Array.from(columns, (column) => (column < 3
        ? (TRIAL * distance) / time
        : (TRIAL * angle) / (attitude!.second - begins))),
      tangent,
    );
    const values: Float64Array = first.slice();
    for (const [index, column] of columns.entries())
      values[column] =
      found.values[index];
    return { ...found, values };
  };

  /** How the begin follows the time when the end stays on its place. */
  const lean = (
    values: Float64Array,
    way: IFlightWay,
    time: number,
  ): Float64Array => {
    const at: Float64Array = new Float64Array(3);
    const pace: Float64Array = new Float64Array(3);
    Cubic.readStagedCurve(place!, begins + time, "left", at, pace);
    const own: Float64Array = read(way, begins + time);
    const out: Float64Array = new Float64Array(values.length);
    if (!tangent.matrix) {
      // Nothing was corrected yet. Without forces the end follows the speed by the time.
      for (let axis: number = 0; axis < 3; ++axis)
        out[axis] = -(own[7 +
        axis] -
        pace[axis]) / time;
      return out;
    }
    const move: Float64Array = solveDense(
      tangent.matrix,
      columns.map((_, row) => (row < 3
        ? -(own[7 + row] - pace[row]) / distance
        : 0)),
    );
    for (const [index, column] of columns.entries()) out[column] = move[index];
    return out;
  };

  return {
    fly,
    solve,
    fit: (wish, time, first) => {
      let now: number = time;
      let values: Float64Array = first;
      let before: { readonly time: number; readonly value: number } | null = null;
      for (let step: number = 0; step < TIMES; ++step) {
        const found = solve(now, values);
        if (found.type !== "met") return { ...found, time: now };
        ({ values } = found);
        const way: IFlightWay = fly(values, now)!;
        const leans: Float64Array = lean(values, way, now);
        const value: number = wish === "slowest" ? (values[0] * leans[0] + values[1] * leans[1] + values[2] * leans[2]) * now : wish(values, way);
        if (wish !== "slowest" && Math.abs(value) <= 1)
          return { type: "met", time: now, values, miss: Math.abs(value) };
        // The first other time is near. The next ones follow the line through two.
        const next: number = before && value !== before.value ? now - (value * (now - before.time)) / (value - before.value) : now * (1 + 1 / 64);
        if (
          wish === "slowest" && before && Math.abs(next - now) <= SLOWEST * now
        )
          return { type: "met", time: now, values, miss: 0 };
        before = { time: now, value };
        const to: number = Math.min(2 * now, Math.max(now / 2, next));
        values = values.map((one, column) => one + leans[column] * (to - now));
        now = to;
      }
      return { type: "spent", time: now, values, miss: before ? Math.abs(before.value) : Infinity };
    },
  };
}

/** What is asked of a flight under forces. */
interface IQuestion {
  /** Second at which it leaves. */
  readonly begins: number;

  /** Make a state about the centre of mass from its speed and its turning. */
  readonly launch: (values: Float64Array) => Float64Array;

  /** Whether the first three numbers, the speed, and the last three, the turning, are open. */
  readonly open: readonly [boolean, boolean];

  /** Place that the root has to reach. Its second is the time that is given. */
  readonly place: IAutoMovieStagedCurve | null;

  /** Attitude that the root has to have, and when. */
  readonly attitude: { readonly second: number; readonly target: IAutoMovieQuaternion } | null;
}
