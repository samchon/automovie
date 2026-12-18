import type {
  AutoMovieInspectionDepthPreset,
  AutoMovieInspectionPosePreset,
  IAutoMovieInspectionPickPoint,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

/** How one delivered frame's guide passes are drawn and what it is asked. */
export interface IAutoMovieRenderDrawFrameOptions {
  /** The depth pass's normalization; `linear` when absent. */
  depth?: AutoMovieInspectionDepthPreset;

  /** What the pose pass draws; `coco18` when absent. */
  pose?: AutoMovieInspectionPosePreset;

  /** Points whose surfaces the frame's first pass returns as `picks`. */
  pick?: readonly IAutoMovieInspectionPickPoint[];

  /** Surface points the frame's first pass places as `tracked`. */
  track?: readonly IAutoMovieDrawnSurfacePoint[];

  /**
   * Whole-body keypoints bound to the figures' skins, which the frame's `pose`
   * pass draws when `pose` is `coco-wholebody`.
   */
  landmarks?: readonly IAutoMovieWholeBodyLandmark[];
}
