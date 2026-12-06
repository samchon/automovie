import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";
import type { SurfaceSwimSwing } from "./SurfaceSwimSwing";

/** A treading arm's sculling. */
export function prepareSurfaceSwimScull(period: number): SurfaceSwimSwing {
  const phase: (t: number) => number = prepareSurfaceSwimPhase(period);
  return (
    _: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmPhrase.ISwing => ({
    upper: [30, 45 + 20 * Math.sin(2 * Math.PI * phase(t)), 0],
    elbow: 60,
  });
}
