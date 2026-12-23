import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetScattered,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanQuantityAnticipation,
  IAutoMovieMotionHumanQuantityBetween,
  IAutoMovieMotionHumanQuantityChoice,
  IAutoMovieMotionHumanQuantityFault,
  IAutoMovieMotionHumanQuantityReaction,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
} from "@automovie/interface";

/**
 * Declare measured ranges, repeat identities and quantity requests.
 * The compiler binds the skill and draws each trial on its occurrence.
 */
export namespace AutoMovieMotionHumanVariation {
  /**
   * Declare a measured quantity by its range across skill, such as a stroke's
   * amplitude or a hold.
   *
   * Use a shared default (`AutoMovieMotionHumanDefaults`) for a number that does
   * not differ with skill.
   *
   * @param props The range, and the skill or repeat to settle it at.
   * @returns The quantity.
   */
  export function quantity(
    props: IAutoMovieMotionHumanVariation.IQuantity,
  ): IAutoMovieMotionHumanPhasesRanged {
    return { type: "range", ...props };
  }

  /**
   * Declare a quantity drawn evenly between two authored bounds, such as a hold
   * of 1.6 to 2.1 seconds.
   *
   * @param props The key, the bounds and their source.
   * @returns The quantity.
   */
  export function between(
    props: IAutoMovieMotionHumanVariation.IBetween,
  ): IAutoMovieMotionHumanQuantityBetween {
    return { type: "between", ...props };
  }

  /**
   * Declare a quantity drawn from weighted options, such as how many times a
   * listener nods.
   *
   * @param props The key, the options with their weights, and their source.
   * @returns The quantity.
   */
  export function choice(
    props: IAutoMovieMotionHumanVariation.IChoice,
  ): IAutoMovieMotionHumanQuantityChoice {
    return { type: "choice", ...props };
  }

  /**
   * Declare where a strike aimed at a body region lands within it.
   *
   * @param of The region's own target.
   * @param props The region's radius, the limb's scatter, the travel, the key
   *   and the manner.
   * @returns The target to strike.
   * @todo Waits for one resolver of every declared frame, here a target with a
   *   deviation drawn once per key. A `scattered` target is refused wherever it is
   *   read today. The target itself then stays as it is.
   */
  export function strike(
    of: IAutoMovieMotionFrameTarget,
    props: IAutoMovieMotionHumanVariation.IStrikeDraw,
  ): IAutoMovieMotionFrameTargetScattered {
    return { type: "scattered", of, scatter: { type: "region", ...props } };
  }

  /**
   * Declare a place that each performance misses by a little: an aimed hand's
   * error, a released prop's scatter, a landing's spread.
   *
   * @param of The place aimed at.
   * @param props The key, the deviation, its bound and the dimensions.
   * @returns The target to aim at.
   * @todo Waits for one resolver of every declared frame, here a target with a
   *   deviation drawn once per key. A `scattered` target is refused wherever it is
   *   read today. The target itself then stays as it is.
   */
  export function offset(
    of: IAutoMovieMotionFrameTarget,
    props: IAutoMovieMotionHumanVariation.IOffset,
  ): IAutoMovieMotionFrameTargetScattered {
    return { type: "scattered", of, scatter: { type: "deviation", ...props } };
  }

  /**
   * Declare how strongly a discipline's fault shows, such as a guard that drops
   * after a punch.
   *
   * Use it as the peak of the movement that shows the fault at full strength.
   *
   * @param props The fault's key, and the discipline or skill to settle it at.
   * @returns The quantity, from 0 to 1.
   */
  export function fault(
    props: IAutoMovieMotionHumanVariation.IFaultProps,
  ): IAutoMovieMotionHumanQuantityFault {
    return { type: "fault", ...props };
  }

  /**
   * Declare a phase as long as a movement that stops on a target of a given
   * size.
   *
   * @param props The travel and the target's width.
   * @returns The phase's length.
   */
  export function accuracy(
    props: Omit<IAutoMovieMotionHumanPhasesAimed, "type">,
  ): IAutoMovieMotionHumanPhasesAimed {
    return { type: "aimed", ...props };
  }

  /**
   * Declare a phase as long as a movement in free space, with no target to stop
   * on.
   *
   * @param props The travel.
   * @returns The phase's length.
   */
  export function transport(
    props: Omit<IAutoMovieMotionHumanPhasesTransport, "type">,
  ): IAutoMovieMotionHumanPhasesTransport {
    return { type: "transport", ...props };
  }

  /**
   * Declare how long before a movement the performer prepares its posture, or
   * rests the gaze on its target.
   *
   * @param props What prepares, and the discipline or skill to settle it at.
   * @returns The quantity, in seconds.
   */
  export function anticipation(
    props: Omit<IAutoMovieMotionHumanQuantityAnticipation, "type">,
  ): IAutoMovieMotionHumanQuantityAnticipation {
    return { type: "anticipation", ...props };
  }

  /**
   * Declare how long a performer takes to answer a stimulus: a partner's move,
   * a word of command or a push.
   *
   * Name the sense and the stimulus, and number further reactions to the same
   * stimulus with `repeat`. State seconds instead for an answer that anticipates
   * its stimulus.
   *
   * @param props The sense, the stimulus and its repeat.
   * @returns The quantity, in seconds.
   */
  export function reaction(
    props: IAutoMovieMotionHumanVariation.IReaction,
  ): IAutoMovieMotionHumanQuantityReaction {
    return { type: "latency", ...props };
  }

  /** Request the distribution of effort across a named segment chain. */
  export function coordination(
    props: IAutoMovieMotionHumanVariation.ICoordination,
  ): IAutoMovieMotionHumanVariation.ICoordinationQuery {
    return { type: "coordination", props };
  }

  /** Bind the measured cohort to the performer during preparation. */
  export function profile(
    props: IAutoMovieMotionHumanVariationProfile,
  ): IAutoMovieMotionHumanVariation.IProfileQuery {
    return { type: "profile", props };
  }
}
