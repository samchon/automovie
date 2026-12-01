import type { AutoMovieGuidePass } from "@automovie/interface";

import { AUTOMOVIE_GUIDE_PASSES } from "../AUTOMOVIE_GUIDE_PASSES";
import { passExtension } from "../guidePassesInternal/internal/passExtension";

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
    ext: string = "png",
    pad: number = 5,
  ): string {
    return AutoMovieRenderMedia.frameName(index, passExtension(pass, ext), pad);
  }

  /** Name one frame in an FFmpeg image sequence. */
  export function frameName(
    index: number,
    ext: string = "png",
    pad: number = 5,
  ): string {
    return `frame_${String(index).padStart(pad, "0")}.${ext}`;
  }
}
