import type { AutoMovieRenderDrawSubjects } from "../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawSubject } from "../draw/IAutoMovieRenderDrawSubject";
import { createEmptyFilm } from "../internal/production-scheduling/createEmptyFilm";
import { selectFilmSubject } from "../internal/production-scheduling/selectFilmSubject";
import { selectFilmSubjects } from "../internal/production-scheduling/selectFilmSubjects";
import type { IAutoMovieRenderFilm } from "./IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /**
   * Expose one film as a draw subject for playback, capture and delivery.
   *
   * Each mount owns a fresh scene. Shot placement uses its own clock.
   * A verdict reader runs once for the mounted performance.
   */
  export function subject<VerdictSource>(
    name: string,
    film: IAutoMovieRenderFilm<VerdictSource>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): IAutoMovieRenderDrawSubject {
    return selectFilmSubject(name, film, readVerdicts);
  }

  /**
   * Expose each named film through the production subject factory.
   *
   * Apply the verdict reader only to films that supply a human performance.
   */
  export function subjects<VerdictSource>(
    films: Readonly<Record<string, IAutoMovieRenderFilm<VerdictSource>>>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): AutoMovieRenderDrawSubjects {
    return selectFilmSubjects(films, readVerdicts);
  }

  /** A film with no scene objects and a neutral background and camera. */
  export function empty(
    timing: Omit<IAutoMovieRenderFilm, "create">,
  ): IAutoMovieRenderFilm {
    return createEmptyFilm(timing);
  }
}
