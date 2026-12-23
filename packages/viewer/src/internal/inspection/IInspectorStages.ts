import type {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderInspection,
} from "@automovie/render";

/**
 * What the inspector's pictures are drawn through, the same stages the draw
 * page delivers one sample with. None allocates anything before a picture needs
 * it.
 */
export interface IInspectorStages {
  /**
   * The stage giving a subject's optics their response.
   */
  readonly response: Pick<AutoMovieRenderFilmResponseStage, "draw" | "dispose">;

  /**
   * The stage measuring a subject's indirect shading around the draw.
   */
  readonly indirect: Pick<AutoMovieRenderFilmIndirectStage, "draw" | "dispose">;

  /**
   * The drawing of a pass that the film's response does not draw.
   */
  readonly shade: AutoMovieRenderInspection.IPreparedShadeDraw;
}
