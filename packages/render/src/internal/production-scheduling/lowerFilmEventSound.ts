import type {
  IAutoMovieMixFilmSound,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";

/** Keep independent sounds and their original findings on the retained edit. */
export function lowerFilmEventSound(
  production: IAutoMovieProductionReader,
): IAutoMovieMixFilmSound.IEventPreparation {
  return statelessFilm().sound(production);
}
