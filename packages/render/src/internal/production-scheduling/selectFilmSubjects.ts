import type { AutoMovieRenderDrawSubjects } from "../../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import { selectFilmSubject } from "./selectFilmSubject";

/**
 * Build the subject factory a production's `src/subjects.ts` exports. Each
 * key selects that film in any host.
 */
export function selectFilmSubjects(
  films: Readonly<Record<string, IAutoMovieRenderFilm>>,
): AutoMovieRenderDrawSubjects {
  return (): Readonly<Record<string, IAutoMovieRenderDrawSubject>> =>
    Object.fromEntries(
      Object.entries(films).map(
        ([name, film]: [string, IAutoMovieRenderFilm]): [
          string,
          IAutoMovieRenderDrawSubject,
        ] => [name, selectFilmSubject(name, film)],
      ),
    );
}
