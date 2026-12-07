import type {
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchEffectorDirectionChoice,
} from "@automovie/interface";

/**
 * The tagged choice of a direction. An axis name is the axis shorthand and
 * flat weights predate the tag; weights declare no tag, so the tag's presence
 * tells the tagged forms from them.
 */
export function readDirection(
  input: IAutoMovieMotionHumanTouchEffector.Direction,
): IAutoMovieMotionHumanTouchEffectorDirectionChoice {
  if (typeof input === "string") return { type: "axis", axis: input };
  return "type" in input ? input : { type: "weights", weights: input };
}
