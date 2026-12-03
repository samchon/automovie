import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";

/**
 * One deliverable video: its running time and the scene it plays.
 *
 * Register a film by name with `AutoMovieRenderFilm.subjects` to share its
 * placement and inspection between the Viewer, captures and delivery.
 * `VerdictSource` is the optional human performance data read by the registry's
 * verdict mapper. A film without this source can omit the type argument.
 */
export interface IAutoMovieRenderFilm<VerdictSource = never> {
  /** Running time in seconds; a whole number of frames at `fps`. */
  durationSeconds: number;

  /**
   * Frames per second of the film's grid, shared by playback, stills and
   * export.
   */
  fps: number;

  /**
   * Delivery raster width in pixels, such as 720 for a vertical short; 1280
   * when absent.
   */
  width?: number;

  /**
   * Delivery raster height in pixels, such as 1280 for a vertical short; 720
   * when absent.
   */
  height?: number;

  /**
   * Prepares the film's scene and exact-time performance for one Viewer mount,
   * reporting progress messages while it loads, measures or decodes.
   */
  create(
    progress?: (message: string) => void,
  ): Promise<IAutoMovieRenderFilmProduction<VerdictSource>>;
}
