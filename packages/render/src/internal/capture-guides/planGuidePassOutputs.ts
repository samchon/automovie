import type {
  AutoMovieGuidePass,
  IAutoMovieGuidePassOutput,
  IAutoMoviePlanGuidePassOutputsProps,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { describeFrames } from "./describeFrames";
import { framePath } from "./framePath";
import { framePattern } from "./framePattern";
import { normalizeGuidePasses } from "./normalizeGuidePasses";
import { passFrames } from "./passFrames";

/**
 * Plan where each requested pass writes its frames inside one frame directory:
 * one capture per pass per frame, at pass-tagged paths.
 *
 * Passes are normalized by `normalizeGuidePasses`, so repeats fold and an
 * unknown name throws; an empty request yields an empty plan. Throws when
 * `frameCount` is not a positive integer. The files are PNG and are numbered
 * from zero with the digits of the last one.
 */
export function planGuidePassOutputs(
  props: IAutoMoviePlanGuidePassOutputsProps,
): IAutoMovieGuidePassOutput[] {
  if (props.frameCount <= 0)
    throw new Error(
      `guide pass frameCount must be a positive integer, but was ${props.frameCount}`,
    );
  const beauty: IAutoMovieRenderFrameSequence = describeFrames({
    folder: props.frameDir,
    count: props.frameCount,
  });
  return normalizeGuidePasses(props.passes).map(
    (pass: AutoMovieGuidePass): IAutoMovieGuidePassOutput => {
      const frames: IAutoMovieRenderFrameSequence = passFrames(beauty, pass);
      return {
        pass,
        firstFrame: framePath(frames, 0),
        lastFrame: framePath(frames, frames.count - 1),
        inputPattern: framePattern(frames),
      };
    },
  );
}
