import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwimImmersed,
  IAutoMovieResult,
} from "@automovie/interface";

import { aquaticSwim } from "../../../internal/aquatic/aquaticSwim";
import { swimmingImmersed } from "../../../internal/swimming/swimmingImmersed";

/** Swimming actions on a level water plane. */
export namespace AutoMovieMotionHumanSwimming {
  /**
   * Float, glide head first or make one breaststroke in still water.
   *
   * Enter immersed with both hands free. The swimmer stays immersed and the
   * duration is kept at any tempo.
   *
   * @param context The swimmer, the water, the duration and the speed or stroke.
   * @returns The immersed motion.
   */
  export function immersed(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return swimmingImmersed(context);
  }

  /** A butterfly bout at the measured V50 cadence. */
  export interface IButterfly {
    /** The world height of the water plane, in metres. */
    water: number;
    /** The number of whole cycles. */
    cycles: number;
  }

  /**
   * Swim whole butterfly cycles in place.
   *
   * Enter immersed with both hands free. Each cycle takes 60/53.3 s at any
   * tempo, the mean V50 cadence of Chollet et al. (2006), Tables 1 to 3
   * (https://doi.org/10.1055/s-2005-865658). Another `swim` action can take
   * over from `relax`.
   *
   * @param context The swimmer, the water and the cycles.
   * @returns The bout with its numbered arm and kick cues.
   */
  export function butterfly(
    context: IAutoMovieMotionHumanActionContext<IButterfly>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return aquaticSwim(context, { ...context.params, stroke: "butterfly" });
  }
}
