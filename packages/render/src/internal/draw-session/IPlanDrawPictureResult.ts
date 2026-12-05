import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

export interface IPlanDrawPictureResult {
  /**
   * The layers a film picture composites, outgoing first, or null.
   */
  layers: IAutoMoviePlaybackLayer[] | null;

  /**
   * One of `layers`, the shot the picture shows most of, or null.
   */
  shown: IAutoMoviePlaybackLayer | null;

  /**
   * The entry and shot the picture is placed as, or null without a `cut`.
   */
  placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
}
