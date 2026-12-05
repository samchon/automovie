import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSwimStroke } from "@automovie/interface";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { butterflyStroke } from "../butterfly/butterflyStroke";

import { keyed as swimStrokeKeyed } from "./keyed";

/**
 * Read the keyed strokes for this body.
 *
 * @param body The body whose proportions set the joint-space keys.
 * @returns The keyed strokes, with angles in degrees, intervals in seconds
 *   and speeds in metres per second.
 */
export function strokes(
  body: IAutoMovieMotionHumanBody,
): Readonly<
  Record<
    IAutoMovieMotionHumanSwimStroke.Name,
    IAutoMovieMotionHumanSwimStroke.IStroke
  >
> {
  const key: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  return {
    breaststroke: swimStrokeKeyed(key, "breaststroke"),
    backstroke: swimStrokeKeyed(key, "backstroke"),
    butterfly: butterflyStroke(body, key),
    float: swimStrokeKeyed(key, "float"),
  };
}
