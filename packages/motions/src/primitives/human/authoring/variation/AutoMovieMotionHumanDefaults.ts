import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartDefaults,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_DEFAULT_ENTRIES } from "../../../../internal/defaults/HUMAN_DEFAULT_ENTRIES";
import { HUMAN_DEFAULT_REFERENCE_STATURE } from "../../../../internal/defaults/HUMAN_DEFAULT_REFERENCE_STATURE";
import { defaultsNumber } from "../../../../internal/defaults/defaultsNumber";
import { defaultsValue } from "../../../../internal/defaults/defaultsValue";
import { prepareDefaults } from "../../../../internal/motion-compiler/occurrence/prepareDefaults";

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
   * Read a default for one occurrence: the act's override, else the entry
   * scaled by the body or the load, else the entry as stated.
   *
   * @param context The occurrence's context: its body scales body-scaled
   *   entries, and it holds the overrides of the occurrence.
   * @param props The key and, for a load-scaled entry, the load's mass.
   * @returns The value to use and the use to report in the part's `defaults`.
   */
  export function value(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.IValue,
  ): IAutoMovieMotionHumanDefault.IValued {
    return defaultsValue(context, props);
  }

  /**
   * Declare a default number, with the occurrence's override applied.
   *
   * @param props The key and, for an entry that a load scales, the load's mass.
   * @returns The quantity, in the entry's unit.
   */
  export function number(
    props: IAutoMovieMotionHumanDefault.INumericValue,
  ): IAutoMovieMotionHumanPhasesDefault;

  /**
   * Read a numeric default for one occurrence, as `value` reads it.
   *
   * @param context The occurrence's context, as `value` takes it.
   * @param props The key and, for a load-scaled entry, the load's mass.
   * @returns The number to use and the use to report.
   */
  export function number(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.INumericValue,
  ): IAutoMovieMotionHumanDefault.INumbered;

  export function number(
    first:
      | IAutoMovieMotionHumanDefault.INumericValue
      | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanDefault.INumericValue,
  ): IAutoMovieMotionHumanPhasesDefault | IAutoMovieMotionHumanDefault.INumbered {
    return props === undefined
      ? { type: "default", ...(first as IAutoMovieMotionHumanDefault.INumericValue) }
      : defaultsNumber(first as IAutoMovieMotionHumanActionContext, props);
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
  ): IAutoMovieMotionHumanPartDefaults;

  /**
   * Prepare the overrides of one occurrence as a part without motion, which
   * every later read of those defaults finds beneath it.
   *
   * @param context The occurrence's context.
   * @param props The overrides, each key at most once.
   * @returns The part, or every finding of the overrides.
   */
  export function override(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.IOverrides,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function override(
    first: IAutoMovieMotionHumanDefault.IOverrides | IAutoMovieMotionHumanActionContext,
    props?: IAutoMovieMotionHumanDefault.IOverrides,
  ):
    | IAutoMovieMotionHumanPartDefaults
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return props === undefined
      ? { type: "defaults", props: first as IAutoMovieMotionHumanDefault.IOverrides }
      : prepareDefaults(first as IAutoMovieMotionHumanActionContext, props, "override");
  }
}
