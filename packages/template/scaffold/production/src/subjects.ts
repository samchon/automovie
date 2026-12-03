import { AutoMovieMotionHumanVerdictInspection } from "@automovie/motions";
import {
  type AutoMovieRenderDrawSubjects,
  AutoMovieRenderFilm,
} from "@automovie/render";

import { films } from "./composition/films";

export const subjects: AutoMovieRenderDrawSubjects =
  AutoMovieRenderFilm.subjects(
    films,
    AutoMovieMotionHumanVerdictInspection.read,
  );
