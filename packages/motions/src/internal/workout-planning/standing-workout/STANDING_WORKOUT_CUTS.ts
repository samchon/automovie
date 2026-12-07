import type {
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { HUMAN_WORKOUT_RELAX_CUT } from "../HUMAN_WORKOUT_RELAX_CUT";

export const STANDING_WORKOUT_CUTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: HUMAN_WORKOUT_RELAX_CUT,
  walk: HUMAN_WORKOUT_RELAX_CUT,
  workout: HUMAN_WORKOUT_RELAX_CUT,
};
