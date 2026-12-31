import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
} from "@automovie/interface";

import { during } from "./during";

/** Retain the arrival wish when the compiler ties its release to the same instant. */
export function goalInterval(
  from: IAutoMovieInstantReference,
  to: IAutoMovieInstantReference | null,
): IAutoMovieStagingGoal.IInterval {
  return to === null
    ? during(from, null)
    : { type: "interval", from, to, atCoincidence: "moment" };
}
