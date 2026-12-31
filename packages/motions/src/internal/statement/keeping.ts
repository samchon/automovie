import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IOwnNames } from "./IOwnNames";
import { during } from "./during";
import { goalInterval } from "./goalInterval";

/**
 * When a wish counts that is met at a moment and kept from there on.
 *
 * An interval has a length, so a wish that is kept for 0 seconds counts at the moment alone.
 */
export function keeping(
  name: string,
  stays: AutoMovieMotionWhen | null,
  end: IAutoMovieInstantReference | null,
  { at }: IOwnNames,
): IAutoMovieInstantReference | IAutoMovieStagingGoal.IInterval {
  const arrival = at(name);
  if (stays === 0) return arrival;
  return typeof stays === "number"
    ? during(arrival, end)
    : goalInterval(arrival, end);
}
