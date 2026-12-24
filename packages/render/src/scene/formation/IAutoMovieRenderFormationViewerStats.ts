import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

/** Per-frame bounded debug summary for one formation. */
export interface IAutoMovieRenderFormationViewerStats {
  /**
   * Anonymous slots assigned to visible batches after chunk culling, by the
   * name of their level of detail, without observing draw submissions or
   * pixels. Their sum with `culled` and `removed` is every anonymous slot of a
   * formation that has a level of detail.
   */
  visible: Record<IAutoMovieCompiledFormationLod["tier"], number>;

  /** Promoted members with an object of their own still inside the frustum. */
  visibleHeroes: number;

  /** Anonymous slots rejected by camera-frustum chunk culling. */
  culled: number;

  /**
   * Anonymous slots a per-member cue has taken out of the shot at this time.
   *
   * Counted apart from `culled`, because the two are different claims: a culled
   * member is off camera and would be drawn if the camera turned, while a
   * removed one is not in the shot at all.
   */
  removed: number;

  /** Named heroes kept outside instance batches. */
  heroes: number;
}
