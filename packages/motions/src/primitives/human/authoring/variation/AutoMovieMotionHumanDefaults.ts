import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartDefaults,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/** Declare a measured value at its use and keep the evidence on any override. */
export namespace AutoMovieMotionHumanDefaults {
  /**
   * Request the resolved quantity and its provenance for the current performer.
   *
   * @param props The key and, for an entry that a load scales, the load's mass.
   * @returns The request.
   * @todo Waits for one table of cited values that the performer's size, the load
   *   and the act's overrides resolve. Then this request is answered from it;
   *   today no query of the compiler reads it.
   */
  export function value(
    props: IAutoMovieMotionHumanDefault.IValue,
  ): IAutoMovieMotionHumanVariation.IDefaultQuery {
    return { type: "default", props };
  }

  /**
   * Use a named numeric quantity in an operand or in the clock.
   *
   * @param props The key and, for an entry that a load scales, the load's mass.
   * @returns The quantity, in the entry's unit.
   * @todo Waits for one table of cited values that the performer's size, the load
   *   and the act's overrides resolve. Then the quantity plays as it stands; today
   *   the compiler refuses it.
   */
  export function number(
    props: IAutoMovieMotionHumanDefault.INumericValue,
  ): IAutoMovieMotionHumanPhasesDefault {
    return { type: "default", ...props };
  }

  /**
   * Replace defaults for one occurrence of an act, each with the study or
   * measurement that justifies the new value.
   *
   * Use it when an action is measured to differ from the shared default. State a
   * value that the scene decides in the action's own parameters.
   *
   * @param props The overrides, each key at most once.
   * @returns The operation to compose.
   * @todo Waits for one table of cited values that every law of the act reads.
   *   Then the overrides replace its entries for the act; today the compiler
   *   refuses the operation.
   */
  export function override(
    props: IAutoMovieMotionHumanDefault.IOverrides,
  ): IAutoMovieMotionHumanPartDefaults {
    return { type: "defaults", props };
  }
}
