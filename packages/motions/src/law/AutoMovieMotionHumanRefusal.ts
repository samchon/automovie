import type {
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanRefusalRange,
} from "@automovie/interface";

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
 * try {
 *   new AutoMovieMotionHumanPerformance(input);
 * } catch (error) {
 *   if (error instanceof AutoMovieMotionHumanRefusal)
 *     console.log(error.axis, error.feasible, error.fix);
 * }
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
   * A refusal.
   *
   * @param props Its facts; the message is composed from them.
   */
  public constructor(props: IAutoMovieMotionHumanRefusal.IProps) {
    super(AutoMovieMotionHumanRefusal.message(props));
    this.name = "HumanRefusal";
    this.kind = props.kind;
    this.performer = props.performer ?? "";
    this.act = props.act ?? "";
    this.instance = props.instance ?? 0;
    this.group = props.group;
    this.axis = props.axis;
    this.value = props.value;
    this.feasible = props.feasible ?? null;
    this.reason = props.reason;
    this.fix = props.fix;
  }

  /**
   * This refusal with its place in the film, keeping any place it already
   * names: a law that named its own performer or action is not overwritten.
   *
   * @param where The performer, the action and the occurrence.
   * @returns The located refusal; this one when it is located already.
   */
  public locate(
    where: IAutoMovieMotionHumanRefusal.IWhere,
  ): IAutoMovieMotionHumanRefusal {
    if (this.performer !== "" && this.act !== "" && this.instance !== 0)
      return this;
    return new AutoMovieMotionHumanRefusal({
      kind: this.kind,
      performer: this.performer === "" ? where.performer : this.performer,
      act: this.act === "" ? where.act : this.act,
      instance: this.instance === 0 ? where.instance : this.instance,
      ...(this.group === undefined ? {} : { group: this.group }),
      axis: this.axis,
      value: this.value,
      feasible: this.feasible,
      reason: this.reason,
      fix: this.fix,
    });
  }

  /**
   * Run a step of the performance at a place in the film: a refusal the step
   * raises leaves located there ({@link AutoMovieMotionHumanRefusal.locate}), and any other
   * error leaves unchanged. This is the one boundary that places a law's
   * refusal; the step's own value is returned as it is.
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
    try {
      return run();
    } catch (error) {
      throw error instanceof AutoMovieMotionHumanRefusal
        ? error.locate(where)
        : error;
    }
  }

  /**
   * The message of a refusal: `performer.act#instance axis: reason; feasible:
   * ...; fix: ...`, the place left out until it is known.
   *
   * @param props The refusal's facts.
   * @returns The message.
   */
  public static message(props: IAutoMovieMotionHumanRefusal.IProps): string {
    const place: string =
      (props.performer ?? "") === "" && (props.act ?? "") === ""
        ? ""
        : `${props.performer ?? ""}${props.performer && props.act ? "." : ""}${props.act ?? ""}${
            (props.instance ?? 0) === 0 ? "" : `#${props.instance}`
          } `;
    const feasible: IAutoMovieMotionHumanRefusal.IFeasible | null =
      props.feasible ?? null;
    return `${place}${props.axis}: ${props.reason}${
      feasible === null ? "" : `; feasible: ${AutoMovieMotionHumanRefusal.describe(feasible)}`
    }; fix: ${props.fix}`;
  }

  /**
   * A feasible set as text: `0.12 to 0.71 m`, `at least 1`, or the alternatives
   * listed.
   *
   * @param feasible The set.
   * @returns The text.
   */
  public static describe(
    feasible: IAutoMovieMotionHumanRefusal.IFeasible,
  ): string {
    if (feasible.kind === "alternatives")
      return feasible.values.length === 0 ? "none" : feasible.values.join(", ");
    const unit: string = feasible.unit === "" ? "" : ` ${feasible.unit}`;
    const whole: string = feasible.whole === true ? " (a whole number)" : "";
    const above: boolean =
      feasible.open === "minimum" || feasible.open === "both";
    const below: boolean =
      feasible.open === "maximum" || feasible.open === "both";
    if (feasible.minimum !== null && feasible.maximum !== null)
      return `${above ? "more than " : ""}${feasible.minimum} to ${below ? "less than " : ""}${feasible.maximum}${unit}${whole}`;
    if (feasible.minimum !== null)
      return `${above ? "more than" : "at least"} ${feasible.minimum}${unit}${whole}`;
    if (feasible.maximum !== null)
      return `${below ? "less than" : "at most"} ${feasible.maximum}${unit}${whole}`;
    return `any${unit}${whole}`;
  }
}

/** Companion types of {@link AutoMovieMotionHumanRefusal}. */
export namespace AutoMovieMotionHumanRefusal {
  /**
   * The classes of refusal as data, from which {@link Kind} is derived: what a
   * page and a test generator list.
   */
  export const KINDS: readonly IAutoMovieMotionHumanRefusal.Kind[] = [
    "parameter",
    "reach",
    "affordance",
    "channel",
    "cut",
    "participant",
    "base",
    "rule",
  ];

  /**
   * Take a measure's answer, or refuse with the facts it failed on.
   *
   * Use it wherever a template needs a reader's result (`Reach.measure`,
   * `Object.check`, `Object.over`, `Frame.doorway`) and has no other course
   * when the reader fails. Skill and seed change nothing here.
   *
   * Modeled on Rust `Result::unwrap`, whose error carries its own report.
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
    if (result.success) return result;
    throw new AutoMovieMotionHumanRefusal({
      kind: result.kind,
      axis: axis ?? result.axis,
      value: result.value,
      feasible: result.feasible,
      reason: result.reason,
      fix: result.fix,
    });
  }

  /**
   * Check an action's numeric parameter and refuse it with the range it
   * accepts.
   *
   * Use it for every count, second and share a law takes, so each refusal has
   * one shape: kind `parameter`, the parameter's name as the axis, the value
   * given, the accepted `range` as `feasible` and the fix "set the axis to"
   * that range. Each check returns the value it passes:
   *
   * - `whole(axis, value, minimum = 1)`: a count, rounded to the nearest whole
   *   number, not below `minimum`;
   * - `integer(axis, value, minimum = 1)`: an authored whole count, refused
   *   rather than rounded where rounding would change the act;
   * - `least(axis, value, minimum, unit = "")`: not below `minimum`;
   * - `above(axis, value, minimum, unit = "")`: above `minimum`, which is
   *   excluded;
   * - `reach(axis, value, maximum, minimum = 0)`: a length the body covers,
   *   refused as `reach`;
   * - `one(axis, value, values)`: one of the alternatives;
   * - `within(axis, value, minimum, maximum, unit = "", open?)`: inside the
   *   band, `open` naming the excluded ends; an infinite end is unbounded and
   *   is reported as `null`.
   *
   * `unit` names the value's unit in the refusal (`"s"`, `"m"`, `"degrees"`),
   * a pure number when empty. Skill and seed change nothing here.
   */
  export namespace Bound {
    /**
     * A count: the value rounded to the nearest whole number, not below a
     * floor.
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
      const count: number = Math.round(value);
      if (count >= minimum) return count;
      throw countRefusal(axis, value, minimum);
    }

    /**
     * An authored whole count, refused rather than rounded where rounding
     * would change the requested act.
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
      if (Number.isInteger(value) && value >= minimum) return value;
      throw countRefusal(axis, value, minimum);
    }

    /**
     * A value not below a floor.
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
      if (value >= minimum) return value;
      throw refuse(axis, value, {
        kind: "range",
        minimum,
        maximum: null,
        unit,
      });
    }

    /**
     * A value above a floor that is itself excluded.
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
      if (value > minimum) return value;
      throw refuse(axis, value, {
        kind: "range",
        minimum,
        maximum: null,
        unit,
        open: "minimum",
      });
    }

    /**
     * A value inside a band; an infinite end is unbounded and is reported as
     * `null`.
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
      open?: IAutoMovieMotionHumanRefusalRange["open"],
    ): number {
      const low: boolean =
        open === "minimum" || open === "both"
          ? value > minimum
          : value >= minimum;
      const high: boolean =
        open === "maximum" || open === "both"
          ? value < maximum
          : value <= maximum;
      if (low && high) return value;
      throw refuse(axis, value, {
        kind: "range",
        minimum: minimum === -Infinity ? null : minimum,
        maximum: maximum === Infinity ? null : maximum,
        unit,
        ...(open === undefined ? {} : { open }),
      });
    }

    /**
     * A length a body has to cover, inside what it can cover: a distance to a
     * grip, a seat's height, a gap to cross.
     *
     * Unlike the other checks it refuses as `reach`, the kind of a target the
     * body cannot get to, so its fix moves the target or the performer.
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
      if (value >= minimum && value <= maximum) return value;
      const feasible: IAutoMovieMotionHumanRefusalRange = {
        kind: "range",
        minimum,
        maximum: maximum === Infinity ? null : maximum,
        unit: "m",
      };
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis,
        value,
        feasible,
        reason: `${axis} lies ${value} m away, outside what this body reaches`,
        fix: `place ${axis} at ${AutoMovieMotionHumanRefusal.describe(feasible)} from the body`,
      });
    }

    /**
     * A choice among alternatives that depend on the act: the rows a table
     * holds, the names a score declares.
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
      const found: Value | undefined = values.find(
        (candidate: Value): boolean => candidate === value,
      );
      if (found !== undefined) return found;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible: { kind: "alternatives", values },
        reason: `${axis} has no "${value}"`,
        fix:
          values.length === 0
            ? `leave ${axis} out`
            : `set ${axis} to one of ${values.join(", ")}`,
      });
    }

    /* The refusal of a count below its floor. */
    function countRefusal(
      axis: string,
      value: number,
      minimum: number,
    ): AutoMovieMotionHumanRefusal {
      return refuse(axis, value, {
        kind: "range",
        minimum,
        maximum: null,
        unit: "",
        whole: true,
      });
    }

    /* The refusal of a value outside a range. */
    function refuse(
      axis: string,
      value: number,
      feasible: IAutoMovieMotionHumanRefusalRange,
    ): AutoMovieMotionHumanRefusal {
      const accepted: string = AutoMovieMotionHumanRefusal.describe(feasible);
      return new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible,
        reason: `${value}${feasible.unit === "" ? "" : ` ${feasible.unit}`} is outside what ${axis} accepts`,
        fix: `set ${axis} to ${accepted}`,
      });
    }
  }
}
