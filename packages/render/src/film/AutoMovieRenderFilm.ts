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
   * Review reads the placed performance's preparation findings. Capture and
   * delivery read its full verdicts once for the mount.
   * A humanPerformance without a verdict reader is drawn, with a finding that nothing judges it.
   */
  export function subject<VerdictSource>(
    name: string,
    film: IAutoMovieRenderFilm<VerdictSource>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
    readPreparedMotion?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts["motionDiagnostics"],
  ): IAutoMovieRenderDrawSubject {
    return selectFilmSubject(name, film, readVerdicts, readPreparedMotion);
  }

  /**
   * Expose each named film through the production subject factory.
   *
   * A humanPerformance without a verdict reader is drawn, with a finding that nothing judges it.
   * Other films ignore both readers.
   */
  export function subjects<VerdictSource>(
    films: Readonly<Record<string, IAutoMovieRenderFilm<VerdictSource>>>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
    readPreparedMotion?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts["motionDiagnostics"],
  ): AutoMovieRenderDrawSubjects {
    return selectFilmSubjects(films, readVerdicts, readPreparedMotion);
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
