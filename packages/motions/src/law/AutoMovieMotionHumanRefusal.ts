import type {
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieErrorRange,
} from "@automovie/interface";

import { HUMAN_REFUSAL_KINDS } from "../internal/human-refusal-diagnostics/HUMAN_REFUSAL_KINDS";
import { admitHumanFloor } from "../internal/human-refusal-diagnostics/admitHumanFloor";
import { admitHumanRefusalAlternative } from "../internal/human-refusal-diagnostics/admitHumanRefusalAlternative";
import { admitHumanRefusalBand } from "../internal/human-refusal-diagnostics/admitHumanRefusalBand";
import { admitHumanRefusalInteger } from "../internal/human-refusal-diagnostics/admitHumanRefusalInteger";
import { admitHumanRefusalReach } from "../internal/human-refusal-diagnostics/admitHumanRefusalReach";
import { describeHumanRefusalFeasible } from "../internal/human-refusal-diagnostics/describeHumanRefusalFeasible";
import { formatHumanRefusal } from "../internal/human-refusal-diagnostics/formatHumanRefusal";
import { locateHumanRefusal } from "../internal/human-refusal-diagnostics/locateHumanRefusal";
import { readHumanRefusalFacts } from "../internal/human-refusal-diagnostics/readHumanRefusalFacts";
import { roundHumanRefusalCount } from "../internal/human-refusal-diagnostics/roundHumanRefusalCount";
import { runLocatedHumanRefusal } from "../internal/human-refusal-diagnostics/runLocatedHumanRefusal";
import { unwrapHumanMeasure } from "../internal/human-refusal-diagnostics/unwrapHumanMeasure";

/**
 * A composition the vocabulary refuses to perform, as a value its author can
 * act on: who was to act, which action, which axis of it is at fault, the value
 * given, what would have been accepted, and what to change.
 *
 * The author of a composition is a coding agent that never sees the film it
 * asks for until it is built, so a refusal is its only feedback. Each refusal
 * therefore names one axis and one repair, and the same facts are fields, so a
 * program reads them without parsing the message:
 *
 * ```ts
 * const prepared = AutoMovieMotionHumanPerformance.prepare(input);
 * if (!prepared.success)
 *   for (const error of prepared.errors)
 *     console.log(error.axis, error.feasible, error.fix);
 * ```
 *
 * A refusal is deterministic: it depends on the composition, the bodies and the
 * places, never on the seed. Repair it at the axis it names (move the target,
 * change the value, release the hand, declare the cut); catching it and
 * carrying on performs nothing.
 *
 * A law that refuses knows the axis but not always its place in the film, so it
 * may raise a refusal with no performer; the performance locates it
 * ({@link AutoMovieMotionHumanRefusal.locate}) before it reaches the author.
 */
export class AutoMovieMotionHumanRefusal extends Error {
  /** Whether required performance data is structurally invalid. */
  public readonly structural: boolean;

  /** The class of refusal. */
  public readonly kind: IAutoMovieMotionHumanRefusal.Kind;

  /**
   * The performer who was to act; empty until the performance locates the
   * refusal.
   */
  public readonly performer: string;

  /** The action refused; empty until located, unless the law named it. */
  public readonly act: string;

  /**
   * Which occurrence of that action in the performer's chain, from 1; 0 until
   * located.
   */
  public readonly instance: number;

  /** The arm group whose solve refused, when the refusal identifies one. */
  public readonly group: number | undefined;

  /** The axis at fault: a parameter's name, or `cut`, `channel`, `base`. */
  public readonly axis: string;

  /** The value given on that axis, as the author wrote it or as it was measured. */
  public readonly value: unknown;

  /**
   * What the axis accepts here: a range, the alternatives, or null when neither
   * applies.
   */
  public readonly feasible: IAutoMovieMotionHumanRefusal.IFeasible | null;

  /** Why it is refused, with the measured numbers. */
  public readonly reason: string;

  /** One sentence naming what to change. */
  public readonly fix: string;

  /**
   * Format the refusal message from the supplied facts.
   *
   * @param props Its facts; the message is composed from them.
   */
  public constructor(props: IAutoMovieMotionHumanRefusal.IProps) {
    super(AutoMovieMotionHumanRefusal.message(props));
    this.name = "HumanRefusal";
    this.structural = props.structural === true;
    const facts: ReturnType<typeof readHumanRefusalFacts> =
      readHumanRefusalFacts(props);
    this.kind = facts.kind;
    this.performer = facts.performer;
    this.act = facts.act;
    this.instance = facts.instance;
    this.group = facts.group;
    this.axis = facts.axis;
    this.value = facts.value;
    this.feasible = facts.feasible;
    this.reason = facts.reason;
    this.fix = facts.fix;
  }

  /**
   * Locate the refusal while preserving any place already named.
   *
   * @param where The performer, the action and the occurrence.
   * @returns The located refusal; this one when it is located already.
   */
  public locate(
    where: IAutoMovieMotionHumanRefusal.IWhere,
  ): IAutoMovieMotionHumanRefusal {
    return locateHumanRefusal(this, where, AutoMovieMotionHumanRefusal);
  }

  /**
   * Run a step, locating its refusals and passing other errors unchanged.
   *
   * @param where The performer, the action and the occurrence the step runs
   *   for.
   * @param run The step.
   * @returns What the step returns.
   */
  public static located<T>(
    where: IAutoMovieMotionHumanRefusal.IWhere,
    run: () => T,
  ): T {
    return runLocatedHumanRefusal(where, run, AutoMovieMotionHumanRefusal);
  }

  /**
   * Format a refusal for display.
   *
   * Use `performer.act#instance axis: reason; feasible: ...; fix: ...`.
   * Omit the place until it is known.
   *
   * @param props The refusal's facts.
   * @returns The message.
   */
  public static message(props: IAutoMovieMotionHumanRefusal.IProps): string {
    return formatHumanRefusal(
      props,
      (feasible: IAutoMovieMotionHumanRefusal.IFeasible): string =>
        AutoMovieMotionHumanRefusal.describe(feasible),
    );
  }

  /**
   * Format a bounded range, a one-sided range or a list of alternatives.
   *
   * @param feasible The set.
   * @returns The text.
   */
  public static describe(
    feasible: IAutoMovieMotionHumanRefusal.IFeasible,
  ): string {
    return describeHumanRefusalFeasible(feasible);
  }
}

/** Companion types of {@link AutoMovieMotionHumanRefusal}. */
export namespace AutoMovieMotionHumanRefusal {
  /**
   * The classes of refusal as data, from which {@link Kind} is derived: what a
   * page and a test generator list.
   */
  export const KINDS: readonly IAutoMovieMotionHumanRefusal.Kind[] =
    HUMAN_REFUSAL_KINDS;

  /**
   * Return the measure's success or raise its refusal.
   *
   * Modeled on Rust `Result::unwrap`. An explicit `axis` overrides the
   * reader's axis in the report.
   *
   * @param result The reader's result.
   * @param axis The template's own input to blame, when it is named otherwise
   *   than the reader's; the reader's axis when absent.
   * @returns The successful result.
   * @throws {AutoMovieMotionHumanRefusal} The failure's kind, value, feasible
   *   set, reason and fix, on `axis`.
   */
  export function unwrap<Result extends { success: true }>(
    result: Result | IAutoMovieMotionHumanMeasureFailure,
    axis?: string,
  ): Result {
    return unwrapHumanMeasure(result, axis, AutoMovieMotionHumanRefusal);
  }

  /**
   * Check action parameters and report their feasible values.
   *
   * Name the parameter with `axis`. The refusal includes the input and its
   * feasible values. An empty `unit` reports a bare number.
   */
  export namespace Bound {
    /**
     * Round to a whole count above or at the minimum.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param minimum The least count; 1 when absent.
     * @returns The whole count.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   count is below the floor (fix: set the axis to the stated range).
     */
    export function whole(
      axis: string,
      value: number,
      minimum: number = 1,
    ): number {
      return roundHumanRefusalCount(
        axis,
        value,
        minimum,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require a whole count without rounding.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param minimum The least count; 1 when absent.
     * @returns The count.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   value is not a whole number or is below the floor.
     */
    export function integer(
      axis: string,
      value: number,
      minimum: number = 1,
    ): number {
      return admitHumanRefusalInteger(
        axis,
        value,
        minimum,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require a value at or above the minimum.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param minimum The floor.
     * @param unit The value's unit; a pure number when empty.
     * @returns The value.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   value is below the floor.
     */
    export function least(
      axis: string,
      value: number,
      minimum: number,
      unit: string = "",
    ): number {
      return admitHumanFloor(
        axis,
        value,
        minimum,
        unit,
        false,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require a value strictly above the minimum.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param minimum The excluded floor.
     * @param unit The value's unit; a pure number when empty.
     * @returns The value.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   value is not above the floor.
     */
    export function above(
      axis: string,
      value: number,
      minimum: number,
      unit: string = "",
    ): number {
      return admitHumanFloor(
        axis,
        value,
        minimum,
        unit,
        true,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require a value in the band.
     *
     * `open` excludes the named ends. Infinite ends are reported as `null`.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param minimum The band's lower end.
     * @param maximum The band's upper end.
     * @param unit The value's unit; a pure number when empty.
     * @param open Which ends are excluded; none when absent.
     * @returns The value.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   value lies outside the band.
     */
    export function within(
      axis: string,
      value: number,
      minimum: number,
      maximum: number,
      unit: string = "",
      open?: IAutoMovieErrorRange["open"],
    ): number {
      return admitHumanRefusalBand(
        axis,
        value,
        minimum,
        maximum,
        unit,
        open,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require a length in the body's reachable band, in metres.
     *
     * @param axis The input that places the target, such as `handle`.
     * @param value The measured length, metres.
     * @param maximum The greatest length the body covers, metres.
     * @param minimum The least; 0 when absent.
     * @returns The length.
     * @throws {AutoMovieMotionHumanRefusal} `reach` on `axis` when the length
     *   lies outside the band (fix: place the target within it).
     */
    export function reach(
      axis: string,
      value: number,
      maximum: number,
      minimum: number = 0,
    ): number {
      return admitHumanRefusalReach(
        axis,
        value,
        maximum,
        minimum,
        AutoMovieMotionHumanRefusal,
      );
    }

    /**
     * Require one of the authored alternatives.
     *
     * @param axis The parameter's name.
     * @param value The value given.
     * @param values What it accepts.
     * @returns The value, as one of the alternatives.
     * @throws {AutoMovieMotionHumanRefusal} `parameter` on `axis` when the
     *   value is none of the alternatives.
     */
    export function one<Value extends string>(
      axis: string,
      value: string,
      values: readonly Value[],
    ): Value {
      return admitHumanRefusalAlternative(
        axis,
        value,
        values,
        AutoMovieMotionHumanRefusal,
      );
    }
  }
}
