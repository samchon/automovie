import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { turnVector } from "../influence/turnVector";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseRowReading } from "./ILooseRowReading";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";
import { squared } from "./squared";

/**
 * Read what the rows of a hold ask at a second.
 *
 * The turn is one vector in the axes of the second end, as a staging states it. A turning speed `w` in
 * these axes changes a turn `r` by `w - r × w / 2 + c r × (r × w)`, so each of its numbers is one row
 * and the others may stay free. A vector and the one the other way round are the same turn. Where all
 * three numbers are held the one that lies nearer to them counts, else the shorter one.
 *
 * @param near The first end.
 * @param far The second end, in whose axes the rows are stated.
 */
export function readRows(
  rows: readonly ILooseRow[],
  near: IStood,
  far: IStood,
  second: number,
): readonly ILooseRowReading[] {
  if (rows.length === 0) return [];
  /** A bound with its rate, metres or radians. */
  function read(
    curve: IAutoMovieStagedCurve | null,
    open: number,
    unit: number,
  ): readonly [value: number, rate: number] {
    if (!curve) return [open, 0];
    const [value, rate]: readonly Float64Array[] = [
      new Float64Array(1),
      new Float64Array(1),
    ];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", value, rate);
    return [value[0] * unit, rate[0] * unit];
  }
  const bounds = rows.map(({ axis, least, most }) => {
    const unit: number = axis > 2 ? AutoMovieGeometryMath.radians(1) : 1;
    return {
      least: read(least, -Infinity, unit),
      most: read(most, Infinity, unit),
    };
  });
  const turn: readonly [number, number, number] = rows.some(
    ({ axis }) => axis > 2,
  )
    ? readBetween()
    : [0, 0, 0];
  const size: number = Math.sqrt(
    turn[0] * turn[0] + turn[1] * turn[1] + turn[2] * turn[2],
  );
  const [half, square]: readonly [number, number] = [size / 2, size * size];
  // (1 - x cot x) / 4 x², by its series where the difference would be nothing but rounding.
  const bent: number = size < 0.01
    ? 1 / 12 + square / 720
    : (1 - (half * AutoMovieGeometryMath.cos(half)) / AutoMovieGeometryMath.sin(half)) / square;

  return rows.map(({ axis }, index): ILooseRowReading => {
    const own: number[] = [0, 0, 0];
    let value: number = 0;
    let way: readonly number[];
    if (axis > 2) {
      const k: number = axis - 3;
      const [next, last]: readonly [number, number] = [(k + 1) % 3, (k + 2) % 3];
      own[k] = 1 - bent * square;
      // The unit vector along `k` cross the turn.
      own[next] = turn[last] / 2;
      own[last] = -turn[next] / 2;
      for (let at: number = 0; at < 3; ++at)
        own[at] += bent * turn[k] * turn[at];
      value = turn[k];
      way = [0, 0, 0, ...turnVector(far.frame!, { x: own[0], y: own[1], z: own[2] }, 1)];
    } else {
      own[axis] = 1;
      const along: readonly number[] = turnVector(far.frame!, { x: own[0], y: own[1], z: own[2] }, 1);
      for (let at: number = 0; at < 3; ++at)
        value += along[at] * (near.place[at] - far.place[at]);
      way = [...along, 0, 0, 0];
    }
    const { least: [low, falls], most: [high, rises] } = bounds[index];
    if (low === high)
      return { way, miss: value - low, rate: falls, state: "held" };
    if (value < low)
      return { way, miss: value - low, rate: falls, state: "pushed" };
    if (value > high)
      return { way, miss: value - high, rate: rises, state: "pushed" };
    return { way, miss: 0, rate: 0, state: "free" };
  });

  /** The turn of the first end in the axes of the second. */
  function readBetween(): readonly [number, number, number] {
    const [x, y, z, w]: readonly number[] = readFrameTurn(far.frame!);
    const found: readonly [number, number, number] = readTurn(
      multiplyTurns([-x, -y, -z, w], readFrameTurn(near.frame!)),
    );
    const wanted: number[] = [];
    for (const [index, { axis }] of rows.entries())
      if (
      axis > 2 &&
      bounds[index].least[0] === bounds[index].most[0]
    )
      wanted[axis -
      3] = bounds[index].least[0];
    const long: number = Math.sqrt(
      found[0] * found[0] + found[1] * found[1] + found[2] * found[2],
    );
    if (long === 0 || [0, 1, 2].some((axis) => wanted[axis] === undefined))
      return found;
    const share: number = 1 - (2 * Math.PI) / long;
    const other: readonly [number, number, number] = [
      share * found[0],
      share * found[1],
      share * found[2],
    ];
    function apart(vector: readonly number[]): number {
      return vector.reduce(
        (sum, one, axis) => sum + squared(one - wanted[axis]),
        0,
      );
    }
    return apart(other) < apart(found) ? other : found;
  }
}

/** One end of a hold as it stands. */
interface IStood {
  readonly place: readonly [number, number, number];

  /** Its frame. Without one no row may ask for what it would tell. */
  readonly frame: Float64Array | null;
}
