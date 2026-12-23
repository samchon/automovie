import type {
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderInspection,
} from "@automovie/render";
import type * as THREE from "three";

/**
 * What the inspector's pictures are drawn through, the same stages the draw
 * page delivers with. None allocates anything before a picture needs it.
 */
export interface IInspectorStages {
  /**
   * The stage giving a subject's optics their response, and the sum of a
   * second's samples.
   */
  readonly response: Pick<
    AutoMovieRenderFilmResponseStage,
    "draw" | "accumulate" | "dispose"
  >;

  /**
   * The multisampled frame of a subject without optics, and the average of a
   * picture drawn with several pixels a side.
   */
  readonly display: Pick<
    AutoMovieRenderFilmDisplay,
    "draw" | "reduce" | "dispose"
  >;

  /** The camera a point of the lens is drawn through. */
  readonly lens: THREE.PerspectiveCamera;

  /**
   * The stage measuring a subject's indirect shading around the draw.
   */
  readonly indirect: Pick<AutoMovieRenderFilmIndirectStage, "draw" | "dispose">;

  /**
   * The drawing of a pass that the film's response does not draw.
   */
  readonly shade: AutoMovieRenderInspection.IPreparedShadeDraw;
}
