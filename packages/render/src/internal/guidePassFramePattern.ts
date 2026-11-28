import type { AutoMovieGuidePass } from "@automovie/interface";

import { framePattern } from "../framePattern";
import { passExtension } from "../guidePassesInternal/internal/passExtension";

/*
 * The ffmpeg `-i` input pattern matching every `guidePassFrameName` of one
 * pass, such as `frame_%05d.depth.png`.
 *
 * `ext` and `pad` must equal those the frames were named with.
 */
export function guidePassFramePattern(
  pass: AutoMovieGuidePass,
  ext: string = "png",
  pad: number = 5,
): string {
  return framePattern(passExtension(pass, ext), pad);
}
