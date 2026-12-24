import type {
  IAutoMovieMotionCourseJet,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

/** Swimming by water pressed out of a cavity that closes and fills again. */
export namespace AutoMovieMotionJet {
  /** The cavity, its opening, the timing of its pulses and the initial course. */
  export type ISwim = Omit<IAutoMovieMotionCourseJet, "type">;

  /**
   * Swim by the pulses of any cavity, such as a bell, a mantle or two valves.
   *
   * Each pulse publishes `contract<k>`, `refill<k>` and `coast<k>` from index zero.
   * The body keeps its attitude when the thrust reverses. A jellyfish's
   * `AutoMovieMotionJellyfish.pulse` and a squid's `AutoMovieMotionSquid.jet` are
   * cases of it.
   *
   * @param props The cavity and its pulses.
   * @returns The swimmer's course.
   */
  export function swim(props: ISwim): IAutoMovieMotionMovementEntity {
    return { type: "entity", course: { type: "jet", ...props } };
  }
}
