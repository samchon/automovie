import type {
  IAutoMovieMotionCourseJet,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import { AutoMovieMotionJet } from "./AutoMovieMotionJet";

/** Jet swimming for a jellyfish bell. */
export namespace AutoMovieMotionJellyfish {
  /** The bell dimensions, pulse timing and straight world course. */
  export type IPulse = Omit<IAutoMovieMotionCourseJet, "type" | "reverseAt">;

  /**
   * Swim along a straight course with repeated bell pulses.
   *
   * Each pulse publishes `contract<k>`, `refill<k>` and `coast<k>` from index
   * zero. Rowing and tentacle motion are staged separately.
   *
   * @see {@link https://doi.org/10.1017/jfm.2013.434 | Alben, Miller and Peng, jet-propelled swimming}
   */
  export function pulse(props: IPulse): IAutoMovieMotionMovementEntity {
    return AutoMovieMotionJet.swim(props);
  }
}
