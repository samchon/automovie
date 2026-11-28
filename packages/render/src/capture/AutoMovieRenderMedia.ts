import { type AutoMovieGuidePass } from "@automovie/interface";

import { AUTOMOVIE_GUIDE_PASSES } from "../AUTOMOVIE_GUIDE_PASSES";
import { frameName as frameNameImpl } from "../frameName";
import { guidePassFrameName as guidePassFrameNameImplementation } from "../internal/guidePassFrameName";

/** Utilities that name rendered media and output locations. */
export namespace AutoMovieRenderMedia {
  /** The ordered runtime registry of admitted guide passes. */
  export function guidePasses(): readonly AutoMovieGuidePass[] {
    return AUTOMOVIE_GUIDE_PASSES;
  }

  /** Name a frame for a guide pass, keeping beauty untagged. */
  export function guidePassFrameName(
    index: number,
    pass: AutoMovieGuidePass,
    ext?: string,
    pad?: number,
  ): string {
    return guidePassFrameNameImplementation(index, pass, ext, pad);
  }

  /** Name one frame in an FFmpeg image sequence. */
  export function frameName(index: number, ext?: string, pad?: number): string {
    return frameNameImpl(index, ext, pad);
  }
}
