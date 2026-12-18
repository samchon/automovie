import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

/**
 * Declares what a performer must enter an action with: the base, the bearing
 * feet, the free hands and the props held.
 *
 * Spread the results into the `require` of `AutoMovieMotionHumanBase.entered`.
 * To act with whichever hand holds a prop, name the side with a `holder` rule
 * instead of requiring one.
 */
export namespace AutoMovieMotionHumanEntry {
  /**
   * Require a base the act can start from, such as standing for a step.
   *
   * @param kinds The bases, any one of which admits the entry.
   * @returns The requirement.
   */
  export function base(
    kinds: readonly IAutoMovieMotionHumanBase.Kind[],
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return { base: kinds };
  }

  /**
   * Require the feet the act stands on to bear.
   *
   * @param sides The feet; both when absent.
   * @returns The requirement.
   */
  export function planted(
    sides: readonly AutoMovieHumanSide[] = ["left", "right"],
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return { planted: sides };
  }

  /**
   * Require a prop in the hand.
   *
   * @param props The prop and the hand, either one when absent.
   * @returns The requirement.
   */
  export function held(
    props: IAutoMovieMotionHumanBase.IEntryHeld,
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return { held: [props] };
  }

  /**
   * Require hands that hold nothing and bear nothing.
   *
   * @param sides The hands.
   * @returns The requirement.
   */
  export function free(
    sides: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return { free: sides };
  }

  /**
   * Require another performer to act with.
   *
   * @param props The partner's subject.
   * @returns The requirement.
   */
  export function partner(
    props: IAutoMovieMotionHumanBase.IEntryPartner,
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return { partner: [props] };
  }
}
