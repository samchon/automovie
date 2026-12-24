import type {
  IAutoMovieMotionCourseJet,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import { AutoMovieMotionJet } from "./AutoMovieMotionJet";

/** Jet swimming for a squid mantle. */
export namespace AutoMovieMotionSquid {
  /** The mantle and funnel dimensions, pulse timing and initial world course. */
  export type IJet = Omit<IAutoMovieMotionCourseJet, "type">;

  /**
   * Swim by mantle pulses with an optional reversal.
   *
   * Bind the leading end toward +Z. A reversal keeps that attitude and
   * reverses the thrust. Each pulse publishes `contract<k>`, `refill<k>` and
   * `coast<k>` from index zero.
   *
   * @see {@link https://doi.org/10.1093/icb/icad086 | York et al., mantle contraction and jet direction}
   * @see {@link https://doi.org/10.1093/icb/icn043 | Bartol et al., arms-first and tail-first jetting}
   */
  export function jet(props: IJet): IAutoMovieMotionMovementEntity {
    return AutoMovieMotionJet.swim(props);
  }
}
