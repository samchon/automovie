import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";

/**
 * The sequence of a pass, by its id, beside the beauty pictures: the pass stands
 * before the extension, as in `frame_042.depth.png`, and beauty is untagged.
 */
export function passFrames(
  beauty: IAutoMovieRenderFrameSequence,
  pass: string,
): IAutoMovieRenderFrameSequence {
  return pass === BEAUTY_PASS.id
    ? beauty
    : { ...beauty, suffix: `.${pass}${beauty.suffix}` };
}
