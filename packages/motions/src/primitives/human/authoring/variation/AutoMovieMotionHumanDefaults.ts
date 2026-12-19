import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartDefaults,
  IAutoMovieMotionHumanPhasesDefault,
} from "@automovie/interface";

import { HUMAN_DEFAULT_ENTRIES } from "../../../../internal/defaults/HUMAN_DEFAULT_ENTRIES";
import { HUMAN_DEFAULT_REFERENCE_STATURE } from "../../../../internal/defaults/HUMAN_DEFAULT_REFERENCE_STATURE";

/**
 * Declares the shared numbers a motion uses when the scene states none, such as
 * how long fingers take to open or how late a partner reacts.
 *
 * Every entry is cited from a study, derived from the body or a measurement, or
 * provisional with the missing measurement named. Give a declared default where
 * an operation takes a number or a phase length. The compiler scales it by the
 * body or the load, and the plan reports it with its source.
 */
export namespace AutoMovieMotionHumanDefaults {
  /** The stature in metres at which a body-scaled entry states its value. */
  export const REFERENCE: number = HUMAN_DEFAULT_REFERENCE_STATURE;

  /**
   * Every default with its unit, its basis and how the body or a load scales it.
   *
   * @returns A fresh copy of the entries; editing it changes no reading.
   */
  export function entries(): Record<
    IAutoMovieMotionHumanDefault.Key,
    IAutoMovieMotionHumanDefault.IEntry
  > {
    return structuredClone(HUMAN_DEFAULT_ENTRIES);
  }

  /**
   * Declare a default number, with the occurrence's override applied.
   *
   * The compiler settles it where it is used. To read its value for an
   * occurrence, settle it with `AutoMovieMotionVariationCompiler`.
   *
   * @param props The key and, for an entry that a load scales, the load's mass.
   * @returns The quantity, in the entry's unit.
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
   */
  export function override(
    props: IAutoMovieMotionHumanDefault.IOverrides,
  ): IAutoMovieMotionHumanPartDefaults {
    return { type: "defaults", props };
  }
}
