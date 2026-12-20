import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMixFilmSound,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** Keep independent sounds and their original findings on the retained edit. */
export function lowerFilmEventSound(
  production: IAutoMovieProductionReader,
): IAutoMovieMixFilmSound.IEventPreparation {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return compiler.film.sound(production);
  } finally {
    compiler.close();
  }
}
