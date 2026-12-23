import type {
  AutoMovieGuidePass,
  AutoMovieInspectionPosePreset,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

import type { IControlDepth } from "./IControlDepth";

/** The `props` argument of `createControlChannelWriter`. */
export interface IControlChannelWriterProps {
  /**
   * Admitted control passes, in request order.
   */
  passes: readonly Exclude<AutoMovieGuidePass, "beauty">[];

  /**
   * Folder the frame files are written into.
   */
  frameDir: string;

  /**
   * Store one file whole.
   */
  write: (path: string, data: Uint8Array) => Promise<void>;

  /**
   * Whether the passes are drawn over a transparent background and keep their
   * coverage as alpha; opaque when absent.
   */
  transparent?: boolean;

  /**
   * The depth pass's normalization the channels are drawn with; the `linear`
   * preset when absent.
   */
  depth?: "relative" | IControlDepth;

  /**
   * What the pose pass drew.
   */
  pose?: AutoMovieInspectionPosePreset;

  /**
   * The whole-body landmarks the pose pass was given, whose indices tell its
   * convention whether face points and toes were drawn.
   */
  landmarks?: readonly IAutoMovieWholeBodyLandmark[];
}
