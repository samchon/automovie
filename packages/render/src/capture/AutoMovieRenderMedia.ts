import type { AutoMovieGuidePass } from "@automovie/interface";

import { frameName as frameNameInternal } from "../internal/capture-guides/frameName";
import { guidePassFrameName as guidePassFrameNameInternal } from "../internal/capture-guides/guidePassFrameName";
import { readCaptureGuidePasses } from "../internal/capture-guides/readCaptureGuidePasses";

/** Utilities that name rendered media and output locations. */
export namespace AutoMovieRenderMedia {
  /** The ordered runtime registry of admitted guide passes. */
  export function guidePasses(): readonly AutoMovieGuidePass[] {
    return readCaptureGuidePasses();
  }

  /** Name a frame for a guide pass, keeping beauty untagged. */
  export const guidePassFrameName: typeof guidePassFrameNameInternal = guidePassFrameNameInternal;

  /** Name one frame in an FFmpeg image sequence. */
  export const frameName: typeof frameNameInternal = frameNameInternal;
}
