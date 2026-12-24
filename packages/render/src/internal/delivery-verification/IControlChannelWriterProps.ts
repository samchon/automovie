import type {
  AutoMovieGuidePass,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import type { IControlDepth } from "./IControlDepth";

/** The `props` argument of `createControlChannelWriter`. */
export interface IControlChannelWriterProps {
  /**
   * Admitted control passes, in request order.
   */
  passes: readonly Exclude<AutoMovieGuidePass, "beauty">[];

  /**
   * The files of the picture the passes stand beside, one for each output
   * frame. Each pass is written under these names with its tag.
   */
  files: IAutoMovieRenderFrameSequence;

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
   * The settings the pose pass was drawn with, which name what it drew.
   */
  pose?: string;

  /**
   * The whole-body landmarks the pose pass was given, whose indices tell its
   * convention whether face points and toes were drawn.
   */
  landmarks?: readonly IAutoMovieWholeBodyLandmark[];
}
