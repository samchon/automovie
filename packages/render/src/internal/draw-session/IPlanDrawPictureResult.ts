import type {
  IAutoMovieColor,
  IAutoMovieFilmColorLayer,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";

export interface IPlanDrawPictureResult {
  /** The authored linear fill for a gap without a shot. */
  readonly filler?: Readonly<IAutoMovieColor>;

  /** The colour of a gap that shows through `layers`, with the weight they leave. Omitted: black. */
  readonly backdrop?: IAutoMovieFilmColorLayer;

  /**
   * The layers a film picture composites, outgoing first, or null.
   */
  layers: AutoMovieRenderDraw.ILayer[] | null;

  /**
   * One of `layers`, the shot the picture shows most of, or null.
   */
  shown: AutoMovieRenderDraw.ILayer | null;

  /**
   * The entry and shot the picture is placed as, or null without a `cut`.
   */
  placed: IAutoMoviePlaybackLayer | null;
}
