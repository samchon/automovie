import type {
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/**
 * Film identity, production inspection sources, prepared geometry queries, the
 * run's verdict reader and the one settled draw sample.
 */
export interface IInspectFilmProductionProps {
  /** The film's name, the scope of its automatic collision layer. */
  name: string;

  /** The production whose inspection sources are read. */
  production: IAutoMovieRenderFilmProduction<unknown>;

  /** The prepared contact query. */
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;

  /**
   * Output frame rate, which locates the preceding output instant; motion
   * between frames is not examined without it.
   */
  fps?: number;

  /** The run's verdict reader; asked only in a capture or delivery sample. */
  verdicts?: () => IAutoMovieRenderFilmProduction.IVerdicts;

  /** The one settled draw sample. */
  sample: IAutoMovieRenderDrawScene.IPlacedSample;
}
