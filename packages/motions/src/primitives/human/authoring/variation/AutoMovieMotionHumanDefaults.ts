import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_DEFAULT_ENTRIES } from "../../../../internal/defaults/HUMAN_DEFAULT_ENTRIES";
import { HUMAN_DEFAULT_REFERENCE_STATURE } from "../../../../internal/defaults/HUMAN_DEFAULT_REFERENCE_STATURE";
import { defaultsNumber } from "../../../../internal/defaults/defaultsNumber";
import { defaultsOverride } from "../../../../internal/defaults/defaultsOverride";
import { defaultsValue } from "../../../../internal/defaults/defaultsValue";

/**
 * The numbers a motion uses when its law states none, such as how long fingers
 * take to open, how far a hand stays from the body, how long a step is, or how
 * late a partner reacts, each with where it comes from.
 *
 * Use it for every value a law would otherwise write as a constant. A law
 * takes a value as a parameter when the scene decides it (a target, a speed
 * the screenplay asks); everything else it reads here, and the authoring
 * owners read their own defaults here too. A tolerance for holding a contact
 * is a default as well (`contact.point`, `contact.turn`, `contact.touch`).
 *
 * Every entry (`entries()`) is cited from a study, derived from the body or a
 * measurement by a named formula, or provisional with the measurement that
 * would settle it named. Each reading (`value`) returns the value and a use
 * record that the reading command puts in its part's `defaults`, so the plan
 * reports every number chosen for it and why. To use another value, an act
 * calls `override` with a citation for it; the override holds for that one
 * occurrence.
 *
 * Skill and seed change nothing here: a default is the same for every
 * performer, scaled only by the body or a load where its entry says so.
 */
export namespace AutoMovieMotionHumanDefaults {
  /**
   * The stature, in metres, at which a body-scaled entry's value is stated:
   * `value` multiplies such an entry by the reading body's stature over this
   * one (provisional, pending the stature of each cited study's own sample).
   */
  export const REFERENCE: number = HUMAN_DEFAULT_REFERENCE_STATURE;

  /**
   * Every default, one per `IAutoMovieMotionHumanDefault.Key`: its value, its
   * unit, its basis (cited, derived or provisional) and, for a value that
   * depends on the body or a load, how it scales. Read a value through `value`,
   * not from this list, so the reading is scaled, overridden and reported.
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
   * Read one default for this performer and occurrence: the number to use and
   * the record that reports it.
   *
   * Call it wherever a law or a command needs a number the scene does not
   * give, and put the returned `use` in the part the command returns
   * (`IAutoMovieMotionHumanPreparedPart.defaults`); a value read and not
   * reported leaves the plan's defaults report incomplete. The value is:
   *
   * - the act's override, where `override` declared one for this key in this
   *   occurrence, reported as cited by the override's citation;
   * - else, for a body-scaled entry (such as `step.length`), the entry's value
   *   times the body's stature over `REFERENCE`, reported as derived;
   * - else, for a load-scaled entry, linear in `load` (kilograms) between the
   *   entry's two measured masses and clamped at both, reported as derived;
   * - else the entry's value as stated, with its own basis.
   *
   * A value is in the entry's unit (`IAutoMovieMotionHumanDefault.Unit`):
   * metres, seconds, degrees, hertz or kilograms, or none for a share or a
   * ratio; `reach.recourse` reads a list of recourses instead of a number.
   * Nothing is refused, and skill and seed change nothing.
   *
   * @param context The occurrence's context: its body scales body-scaled
   *   entries, and it holds the overrides `override` declared.
   * @param props `key`, the default to read; `load`, a load's mass in
   *   kilograms, read only by a load-scaled entry (its lighter measured mass
   *   when absent).
   * @returns `value`, the number (or list) to use, and `use`, the record to put
   *   in the part's `defaults`: the key, the value, its unit, its basis and
   *   whether an override supplied it.
   */
  export function value(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.IValue,
  ): IAutoMovieMotionHumanDefault.IValued {
    return defaultsValue(context, props);
  }

  /**
   * A numeric default for this occurrence, read as `value` reads it: every key
   * but the recourse ladder, whose value is a list.
   *
   * @param context The occurrence's context, as `value` takes it.
   * @param props The key and, for a load-scaled entry, the load's mass.
   * @returns The number to use and the use to report.
   */
  export function number(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.INumericValue,
  ): IAutoMovieMotionHumanDefault.INumbered {
    return defaultsNumber(context, props);
  }

  /**
   * Replace defaults for one occurrence of an act, each with the study or
   * measurement that justifies the new value.
   *
   * Use it when a law's motion is measured to differ from the shared default
   * (a sport's own catch timing, a heavy object's slower lift); a value the
   * scene decides belongs in the law's parameters instead. Call it first in
   * the law's `plan` and pass the admitted part beneath the commands that read
   * the keys it overrides (`AutoMovieMotionHumanAuthoring.over`): every
   * `value` reading of an overridden key on that context returns the
   * override, and other contexts keep the entries. Add the returned part to
   * the act's parts too, so the report lists each override.
   *
   * @param context The occurrence's context.
   * @param props `overrides`, each a `key`, the `value` in that key's unit
   *   (its entry's `unit`), and a `citation` (author, year and table or
   *   figure) that must not be empty; each key at most once.
   * @returns The part with its cited uses, or all invalid arm swing caps,
   *   missing citations and repeated keys in input order.
   */
  export function override(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDefault.IOverrides,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    return defaultsOverride(context, props);
  }
}
