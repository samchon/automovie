import type {
  AutoMovieRenderDrawFilm,
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderInspection,
} from "@automovie/render";

/**
 * What the inspector's pictures are drawn through, the same stages the draw
 * page delivers with. None allocates anything before a picture needs it.
 */
export interface IInspectorStages {
  /** The stages of the film's own pictures, or null without a WebGL renderer. */
  readonly film: AutoMovieRenderDrawFilm.IStages | null;

  /** The average of a picture drawn with several pixels a side. */
  readonly display: Pick<AutoMovieRenderFilmDisplay, "reduce" | "dispose">;

  /**
   * The drawing of a pass that the film's response does not draw.
   */
  readonly shade: AutoMovieRenderInspection.IPreparedShadeDraw;
}
