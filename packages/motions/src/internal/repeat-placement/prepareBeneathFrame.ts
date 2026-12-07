import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { BeneathFrame } from "./BeneathFrame";

/**
 * Prepare a target's frame on the posture so far; what cannot be read is
 * refused where it is read.
 */
export function prepareBeneathFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): BeneathFrame {
  if (target.type === "world") return () => target.transform;
  try {
    const frame: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
      context,
      target,
    );
    return (posture, t) => frame(() => posture).at(t);
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}
