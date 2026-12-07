import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { SURFACE_SWIM_CYCLE_PULL } from "../SURFACE_SWIM_CYCLE_PULL";
import type { SurfaceSwimSwing } from "./SurfaceSwimSwing";
import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";

/** A crawling arm: the pull under the water, then the recovery over it. */
export function prepareSurfaceSwimCrawl(
  period: number,
  offset: number,
): SurfaceSwimSwing {
  const phase: (t: number) => number = prepareSurfaceSwimPhase(period, offset);
  const recovery: number = 1 - SURFACE_SWIM_CYCLE_PULL;
  return (
    _: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmPhrase.ISwing => {
    const u: number = phase(t);
    if (u < SURFACE_SWIM_CYCLE_PULL) {
      const w: number = u / SURFACE_SWIM_CYCLE_PULL;
      const sine: number = Math.sin(Math.PI * w);
      return {
        upper: [45 * sine, 180 * (0.5 + 0.5 * Math.cos(Math.PI * w)), 0],
        elbow: 40 * sine,
      };
    }
    const w: number = (u - SURFACE_SWIM_CYCLE_PULL) / recovery;
    const sine: number = Math.sin(Math.PI * w);
    return {
      upper: [-20 * sine, 180 * (0.5 - 0.5 * Math.cos(Math.PI * w)), 45 * sine],
      elbow: 90 * sine,
    };
  };
}
