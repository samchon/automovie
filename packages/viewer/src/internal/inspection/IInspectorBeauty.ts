import type {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
} from "@automovie/render";

/**
 * The inspector's beauty picture stages: a subject's optics and indirect
 * shading through the stages the draw page delivers one sample with. Both
 * allocate nothing for a subject that never asks for them.
 */
export interface IInspectorBeauty {
  /**
   * The stage giving a subject's optics their response.
   */
  readonly response: Pick<AutoMovieRenderFilmResponseStage, "draw" | "dispose">;

  /**
   * The stage measuring a subject's indirect shading around the draw.
   */
  readonly indirect: Pick<AutoMovieRenderFilmIndirectStage, "draw" | "dispose">;
}
