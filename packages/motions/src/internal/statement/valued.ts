import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import { measured } from "./measured";

/** The wish that a coordinate has a value, within a spread. */
export function valued(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  { coordinate, value, spread, rank }: IAutoMovieMotionBend,
): Omit<IAutoMovieStagingGoal, "location"> {
  const goal = measured(id, when, { type: "coordinate", coordinate }, { least: value, most: value }, spread);
  return rank === undefined ? goal : { ...goal, rank };
}
