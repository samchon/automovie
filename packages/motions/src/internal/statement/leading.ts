import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingBase,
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
): IAutoMovieStagingBase["during"] {
  const arrival = at(name);
  if (arrives === undefined || arrives === 0) return during(arrival, end);
  const approach = during(at("begin"), arrival);
  return typeof arrives === "number"
    ? approach
    : { ...approach, atCoincidence: { to: end } };
}
