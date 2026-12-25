import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";

/** How one delivered frame's passes are drawn and what it is asked. */
export interface IAutoMovieRenderDrawFrameOptions {
  /**
   * Settings of the passes by pass id, in the text of a request, such as
   * `linear:2,30` for `depth`; the defaults of a pass left out.
   */
  settings?: Readonly<Record<string, string>>;

  /** Points whose surfaces the frame's first pass returns as `picks`. */
  pick?: readonly IAutoMovieInspectionPickPoint[];

  /** Surface points the frame's first pass places as `tracked`. */
  track?: readonly IAutoMovieDrawnSurfacePoint[];

  /**
   * Read the beauty pass back as 16-bit RGBA (`rgba64le`) from a half-float
   * target for >8-bit video delivery. `"pq"` and `"hlg"` read uncut linear
   * light before the display curve so highlights above white are preserved.
   */
  deep?: "srgb" | "pq" | "hlg";
}
