import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseHold } from "./ILooseHold";
import { readEnd } from "./readEnd";
import { squared } from "./squared";

/**
 * Read how long the way of a hold through several places is.
 *
 * Each place moves the length by its movement along `way`, the sum of the directions that come from its neighbours.
 */
export function readStrand(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  { a, b, over, rows: [{ most }] }: Pick<ILooseHold, "a" | "b" | "rows"> & { readonly over: readonly ILooseEnd[] },
  places: Float64Array,
  states: Float64Array,
  second: number,
  side: "left" | "right" = "left",
): IStrandReading {
  const seats = [a, ...over, b].map((end) => {
    const known: ILooseEndReading = readEnd(one, end, places, states, second, side);
    return { end, known, place: known.place };
  });
  const legs = seats.slice(1).map(
    ({ place: [x, y, z] }, k): IStrandReading["legs"][number] => {
      const [u, v, w] = seats[k].place;
      const long: number = Math.sqrt(
        squared(x - u) + squared(y - v) + squared(z - w),
      );
      return {
        long,
        along: long > 0
          ? [(x - u) / long, (y - v) / long, (z - w) / long]
          : [0, 0, 0],
      };
    },
  );
  function wayOf(stop: number, axis: number): number {
    return (stop > 0 ? legs[stop - 1].along[axis] : 0) -
      (stop < legs.length ? legs[stop].along[axis] : 0);
  }
  const length: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(most!, second, side, length);
  return {
    legs,
    length: length[0],
    miss: legs.reduce((sum, { long }) => sum + long, 0) - length[0],
    stops: seats.map((seat, stop) => ({
      ...seat,
      way: [wayOf(stop, 0), wayOf(stop, 1), wayOf(stop, 2)],
    })),
  };
}

/** A way through several places at a second. */
interface IStrandReading {
  /** The places in their order, each with the whole reading of its end. */
  readonly stops: readonly { readonly end: ILooseEnd; readonly known: ILooseEndReading; readonly place: readonly [number, number, number]; readonly way: readonly [number, number, number] }[];

  /** The straight parts between them: the direction and the length in metres. One without a length has no direction. */
  readonly legs: readonly { readonly along: readonly [number, number, number]; readonly long: number }[];

  /** Greatest length of the way, or that without a pull, metres. */
  readonly length: number;

  /** Metres by which the way is longer than it may be. It is negative while the way is slack. */
  readonly miss: number;
}
