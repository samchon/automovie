import {
  AutoMovieCoreMotionJet,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type { IAutoMovieResult } from "@automovie/interface";

import { pulse as pulseImplementation } from "../../../internal/nonhuman-propulsion/jellyfish-motion/pulse";

/** Jet swimming for a jellyfish bell. */
export namespace AutoMovieMotionJellyfish {
  /** The bell dimensions, pulse timing and straight world course. */
  export type IPulse = AutoMovieCoreMotionJet.IProps;

  /**
   * Swim along a straight course with repeated bell pulses.
   *
   * Radii and depth are in metres, loaded mass in kilograms and drag per
   * metre. Pulse period is in seconds, with contraction, refill and closing
   * as shares. The first pulse enters at the settled inlet speed.
   *
   * `at(t)` holds the endpoints outside the plan and points +Z along travel.
   * Drive radial bell closure with `closing(t)`. Each pulse emits
   * `contract<k>`, `refill<k>` and `coast<k>` from index zero. Use separate
   * wake and appendage primitives for rowing and tentacle motion.
   *
   * @param props The bell geometry, water, timing and world placement.
   * @returns The prepared swim or the jet kernel's refusal and correction.
   * @see {@link AutoMovieCoreMotionJet.prepare} for admission and the pulse model.
   * @see {@link https://doi.org/10.1017/jfm.2013.434 | Alben, Miller and Peng, jet-propelled swimming}
   */
  export function pulse(
    props: IPulse,
  ): IAutoMovieResult<
    AutoMovieCoreMotionJet.IPlan,
    IAutoMovieCoreKernelError<AutoMovieCoreMotionJet.RefusalKind>,
    null
  > {
    return pulseImplementation(props);
  }
}
