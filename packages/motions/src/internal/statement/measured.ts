import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingBound,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import { windowOf } from "./windowOf";

/** The wish that a measure lies within bounds. */
export function measured(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  measure: IAutoMovieStagingMeasure,
  within: IAutoMovieStagingBound,
  tolerance?: number,
): Omit<IAutoMovieStagingGoal, "location"> {
  return {
    type: "goal",
    id,
    when: windowOf(when),
    aim: {
      type: "measure",
      measure,
      within,
      ...(tolerance === undefined ? {} : { tolerance }),
    },
  };
}
