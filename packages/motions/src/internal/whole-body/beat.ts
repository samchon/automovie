import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";

/** One beat of a course, so many seconds after the beat before, or at a moment that something else gives. What is not stated of it is left open. */
export function beat(
  name: string,
  arrives: AutoMovieMotionWhen,
  more: Partial<Omit<AutoMovieMotionPassage.ICourse.IBeat, "name" | "arrives">> = {},
): AutoMovieMotionPassage.ICourse.IBeat {
  return {
    name,
    arrives,
    sets: null,
    turns: null,
    root: null,
    named: [],
    joints: [],
    free: [],
    ...more,
  };
}
