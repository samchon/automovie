import type { AutoMovieRenderDrawSubjects } from "../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawSubject } from "../draw/IAutoMovieRenderDrawSubject";
import { createEmptyFilm } from "../internal/production-scheduling/createEmptyFilm";
import { selectFilmSubject } from "../internal/production-scheduling/selectFilmSubject";
import { selectFilmSubjects } from "../internal/production-scheduling/selectFilmSubjects";
import type { IAutoMovieRenderFilm } from "./IAutoMovieRenderFilm";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /**
   * Expose one film as a draw subject for playback, capture and delivery.
   *
   * Each mount owns a fresh scene. Shot placement uses its own clock.
   */
  export function subject(
    name: string,
    film: IAutoMovieRenderFilm,
  ): IAutoMovieRenderDrawSubject {
    return selectFilmSubject(name, film);
  }

  /** Expose each named film through the production subject factory. */
  export function subjects(
    films: Readonly<Record<string, IAutoMovieRenderFilm>>,
  ): AutoMovieRenderDrawSubjects {
    return selectFilmSubjects(films);
  }

  /**
   * A film with an empty black scene and a camera at the origin, which the
   * first seek fits to whatever has been put into the scene by then.
   */
  export function empty(
    timing: Omit<IAutoMovieRenderFilm, "create">,
  ): IAutoMovieRenderFilm {
    return createEmptyFilm(timing);
  }
}
