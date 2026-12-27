import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IOwnNames } from "./IOwnNames";
import { during } from "./during";

/** When the base of a meeting counts: on the way to it, or while it lasts where both have met from the begin on. */
export function leading(
  name: string,
  arrives: AutoMovieMotionWhen | undefined,
  end: IAutoMovieInstantReference | null,
  { at }: IOwnNames,
): IAutoMovieStagingInterval {
  return arrives === undefined || arrives === 0
    ? during(at(name), end)
    : during(at("begin"), at(name));
}
