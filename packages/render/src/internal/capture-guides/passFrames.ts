import type { AutoMovieGuidePass } from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";

/**
 * The sequence of one guide pass beside the beauty pictures: the pass stands
 * before the extension, as in `frame_042.depth.png`, and beauty is untagged.
 */
export function passFrames(
  beauty: IAutoMovieRenderFrameSequence,
  pass: AutoMovieGuidePass,
): IAutoMovieRenderFrameSequence {
  return pass === "beauty"
    ? beauty
    : { ...beauty, suffix: `.${pass}${beauty.suffix}` };
}
