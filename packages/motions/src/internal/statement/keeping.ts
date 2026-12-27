import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IOwnNames } from "./IOwnNames";
import { during } from "./during";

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
): IAutoMovieInstantReference | IAutoMovieStagingInterval {
  return stays === 0 ? at(name) : during(at(name), end);
}
