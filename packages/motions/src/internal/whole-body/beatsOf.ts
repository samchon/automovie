import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";
import type { floorWays } from "./floorWays";
import { stanceOf } from "./stanceOf";
import { standsOn } from "./standsOn";

/**
 * The beats of a course through positions of a body.
 *
 * @param first Beat from which the first position sets out.
 */
export function beatsOf(
  who: standsOn.IStanding,
  positions: readonly beatsOf.IPosition[],
  first: string = "still",
  carries?: readonly string[],
): readonly AutoMovieMotionPassage.ICourse.IBeat[] {
  const standing = standsOn(who);
  return positions.map(({ name, arrives, after, sets = null, ...pose }, index) =>
    beat(name, arrives, {
      ...stanceOf(who, pose, carries, standing),
      ...(after === undefined ? {} : { after }),
      sets: index === 0 ? first : sets,
    }),
  );
}
export namespace beatsOf {
  /** A stance timed from the preceding beat unless the course names another origin. */
  export interface IPosition extends stanceOf.IPose,
    Pick<floorWays.IPosition, "name" | "sets">,
    Pick<AutoMovieMotionPassage.ICourse.IBeat, "after"> {
    readonly arrives: AutoMovieMotionWhen;
  }
}
