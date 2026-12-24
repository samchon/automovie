import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieNumberDrawn,
} from "@automovie/interface";

import { shifted } from "../statement/shifted";
import { drawnOff } from "./drawnOff";

/**
 * A place that is missed by habit and by chance: the same way at every occasion of a body, and
 * another way at each one.
 *
 * A manner of the body that names the act gives the seed.
 *
 * @param by Standard deviation along the axes of the place, metres. An axis that is absent is
 *   met exactly.
 * @param key Equal for places that the body misses by the same habit.
 */
export function offTarget(
  target: IAutoMovieFrameReference,
  by: offTarget.IDeviation,
  key: string,
): IAutoMovieFrameOffset {
  const drawn = (
    per: IAutoMovieNumberDrawn["per"],
  ): IAutoMovieFrameOffset.IShift => {
    const shift: { -readonly [axis in keyof IAutoMovieFrameOffset.IShift]: IAutoMovieFrameOffset.IShift[axis] } = {};
    for (const axis of ["x", "y", "z"] as const) {
      const deviation: number | undefined = by[axis];
      if (deviation !== undefined)
        shift[axis] = drawnOff(deviation, per, `${key} ${axis}`);
    }
    return shift;
  };
  return shifted(shifted(target, drawn("body")), drawn("occurrence"));
}
export namespace offTarget {
  /** Standard deviations, metres. */
  export interface IDeviation {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
  }
}
