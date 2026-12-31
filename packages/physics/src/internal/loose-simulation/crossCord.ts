import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseMesh } from "./ILooseMesh";
import { shareNearest } from "./shareNearest";

/**
 * Find where a known line goes through a cord at rest.
 *
 * It does wherever it comes nearer to the axis than the radius, once for each time that it comes: at
 * the nearest place of that time.
 */
export function crossCord(
  { cells, parents }: ILooseMesh,
  rest: Float64Array,
  radius: number,
  { path, seconds, statement }: AutoMoviePhysicsLooseSimulation.ICut,
): readonly ILooseCut[] {
  function placeOf(
    values: Float64Array,
    point: number,
  ): readonly [number, number, number] {
    return [values[3 * point], values[3 * point + 1], values[3 * point + 2]];
  }
  function mix(
    from: readonly number[],
    to: readonly number[],
    share: number,
  ): readonly number[] {
    return from.map((value, axis) => value + share * (to[axis] - value));
  }
  const near: INear[] = [];
  for (let stretch: number = 0; stretch + 1 < seconds.length; ++stretch) {
    const [from, to]: readonly (readonly [number, number, number])[] = [
      placeOf(path, stretch),
      placeOf(path, stretch + 1),
    ];
    for (let cell: number = 0; cell < parents.length; ++cell) {
      const [a, b]: readonly (readonly [number, number, number])[] = [
        placeOf(rest, cells[2 * cell]),
        placeOf(rest, cells[2 * cell + 1]),
      ];
      const feet: readonly [number, number] = shareNearest(a, b, from, to);
      const offset = (axis: number): number =>
        a[axis]! - from[axis]! + feet[0] * (b[axis]! - a[axis]!) -
        feet[1] * (to[axis]! - from[axis]!);
      const apart = AutoMovieGeometryMath.hypot(offset(0), offset(1), offset(2));
      if (apart <= radius) near.push({ cell, stretch, feet, apart });
    }
  }
  /** Whether two of them follow each other along the cord and along the line. */
  function joins(one: INear, other: INear): boolean {
    const [a, b]: [number, number] = [2 * one.cell, 2 * other.cell];
    return Math.abs(one.stretch - other.stretch) <= 1
      && (one.cell === other.cell ||
        cells[a] === cells[b +
        1] ||
        cells[a +
        1] === cells[b] ||
        cells[a] === cells[b] ||
        cells[a +
        1] === cells[b +
        1]);
  }
  return near.filter((one, at) => !near.some((other, index) => index !== at && joins(one, other) && (other.apart < one.apart || (other.apart === one.apart && index < at)))).map(
    ({ cell, stretch, feet: [u, w] }) => {
      const place: ILooseCut.IPlace = {
        cell,
        place: mix(
          placeOf(rest, cells[2 * cell]),
          placeOf(rest, cells[2 * cell + 1]),
          u,
        ),
      };
      return {
        from: place,
        to: place,
        second: seconds[stretch] + w * (seconds[stretch + 1] - seconds[stretch]),
        statement,
      };
    },
  );
}

/** A piece of the cord and a stretch of the line that come near to each other. */
interface INear {
  readonly cell: number;
  readonly stretch: number;

  /** Shares of both at which they are nearest. */
  readonly feet: readonly [number, number];

  /** Metres there. */
  readonly apart: number;
}
