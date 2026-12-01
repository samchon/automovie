import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedLift,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanCarriedCoupling } from "./HumanCarriedCoupling";

/*
 * The acts of a named carry, one per role: the borne person (`HumanCarried.
 * borne`) and each bearer (`HumanCarried.bearing`). Both roles lay out the same
 * phases from the same parameters, each length kept as stated, so their clocks
 * agree: the lift, the hold and the set-down inside the carry's seconds. The
 * borne body is lifted onto its bearer over the lift and set down over the
 * set-down, on its feet or laid on the floor as `down` says, and each bearer's
 * hands reach their holds over the lift and let go over the set-down, all by
 * `AutoMovieMotionHumanBearing.couple`.
 */
export namespace HumanCarriedAct {
  /*
   * The borne person's act.
   * Parameter context: The borne person's context.
   * Parameter rows: The carries' rows (`HumanCarried.CARRIES`).
   * Parameter take: The lift's seconds when unstated.
   * Returns: The act.
   * A `participant` refusal on `partner` when none or the person itself is
   * named; a `parameter` refusal on `with` for a second helper on a carry with
   * no other side, and on the times as `phases` refuses; the couple's refusals.
   */
  export function borne(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne>,
    rows: Rows,
    take: number,
  ): IAutoMovieMotionHumanAuthoring.IAct {
    const params: IAutoMovieMotionHumanCarried.IBorne = context.params;
    const by: string | undefined = params.partner;
    if (by === undefined || by === context.subject)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: by ?? null,
        reason:
          by === undefined
            ? "a carried person rests on a bearer, and none is named"
            : "a person is carried by someone else",
        fix: "name the performer who carries this one",
      });
    const carry: IAutoMovieMotionHumanCarried.Carry =
      params.carry ?? "piggyback";
    const other: IAutoMovieMotionHumanCarried.Carry | undefined =
      params.with === undefined
        ? undefined
        : paired(carry, params.with, "with");
    const phases: IAutoMovieMotionHumanPhases<Instant> = timed(
      context,
      params,
      take,
    );
    return {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanBearing.couple(context, {
          role: "borne",
          partners: {
            bearer: by,
            borne: context.subject,
            ...(params.with === undefined ? {} : { second: params.with }),
          },
          key: HumanCarriedCoupling.key(carry, rows),
          ...(other === undefined
            ? {}
            : { secondKey: HumanCarriedCoupling.key(other, rows) }),
          ...(params.mass === undefined ? {} : { extra: params.mass }),
          ...window(phases),
          ...(params.down === undefined ? {} : { down: params.down }),
        }),
      ],
    };
  }

  /*
   * A bearer's act: the first bearer's, or the second helper's when its carry
   * is the other side of the first's.
   * Parameter context: The bearer's context.
   * Parameter rows: The carries' rows (`HumanCarried.CARRIES`).
   * Parameter take: The lift's seconds when unstated.
   * Returns: The act.
   * A `parameter` refusal on `of` when no person carried is named, and on the
   * times as `phases` refuses; the couple's refusals.
   */
  export function bearing(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBearing>,
    rows: Rows,
    take: number,
  ): IAutoMovieMotionHumanAuthoring.IAct {
    const params: IAutoMovieMotionHumanCarried.IBearing = context.params;
    const of: string | undefined = params.of;
    if (of === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "of",
        value: null,
        reason:
          "a bearer's hands hold the person carried, and no person carried is named",
        fix: "name the performer this one carries",
      });
    const carry: IAutoMovieMotionHumanCarried.Carry =
      params.carry ?? "piggyback";
    // With two helpers, the one whose carry is the other side of a paired
    // carry is the second; the key is the first's.
    const first: IAutoMovieMotionHumanCarried.Carry | undefined =
      params.beside === undefined
        ? undefined
        : (
            Object.keys(
              HumanCarriedCoupling.PAIRED,
            ) as IAutoMovieMotionHumanCarried.Carry[]
          ).find(
            (c: IAutoMovieMotionHumanCarried.Carry): boolean =>
              HumanCarriedCoupling.PAIRED[c] === carry,
          );
    const lead: IAutoMovieMotionHumanCarried.Carry = first ?? carry;
    const other: IAutoMovieMotionHumanCarried.Carry | undefined =
      params.beside === undefined
        ? undefined
        : paired(lead, params.beside, "beside");
    const phases: IAutoMovieMotionHumanPhases<Instant> = timed(
      context,
      params,
      take,
    );
    return {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanBearing.couple(context, {
          role: first === undefined ? "bearer" : "second",
          partners:
            params.beside === undefined
              ? { bearer: context.subject, borne: of }
              : first === undefined
                ? { bearer: context.subject, borne: of, second: params.beside }
                : { bearer: params.beside, borne: of, second: context.subject },
          key: HumanCarriedCoupling.key(lead, rows),
          ...(other === undefined
            ? {}
            : { secondKey: HumanCarriedCoupling.key(other, rows) }),
          ...(params.mass === undefined ? {} : { extra: params.mass }),
          ...window(phases),
          ...(params.down === undefined ? {} : { down: params.down }),
        }),
      ],
    };
  }
}

/*
 * The carries' rows.
 */
type Rows = Readonly<
  Record<IAutoMovieMotionHumanCarried.Carry, IAutoMovieMotionHumanCarried.IRow>
>;

/*
 * The carry's instants: the lift opens at the start, the hold at `held` and
 * the set-down at `setDown`.
 */
type Instant = "start" | "lift" | "held" | "setDown" | "end";

/*
 * The carry's phases inside its seconds: the lift (`take` when unstated), the
 * hold, and the set-down (none when unstated), each kept as stated.
 */
function timed(
  context: IAutoMovieMotionHumanActionContext,
  params: { hold?: number } & IAutoMovieMotionHumanCarriedLift.IParams,
  take: number,
): IAutoMovieMotionHumanPhases<Instant> {
  const seconds: number = AutoMovieMotionHumanRefusal.Bound.above("hold", params.hold ?? 2, 0, "s");
  const lift: number = AutoMovieMotionHumanRefusal.Bound.least("lift", params.lift ?? take, 0, "s");
  const setDown: number = AutoMovieMotionHumanRefusal.Bound.least(
    "setDown",
    params.setDown ?? 0,
    0,
    "s",
  );
  if (!(lift + setDown < seconds))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lift",
      value: lift,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Math.max(0, seconds - setDown),
        unit: "s",
        open: "maximum",
      },
      reason: `the lift (${lift} s) and the set-down (${setDown} s) leave nothing of the carry's ${seconds} s to hold`,
      fix: "shorten the lift or the set-down, or lengthen the carry",
    });
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lift, fixed: true },
      { name: "held", length: seconds - lift - setDown, fixed: true },
      { name: "setDown", length: setDown, fixed: true },
    ],
  });
}

/*
 * The couple's window on the carry's phases: held from `held` to `setDown`,
 * lifted from the start when the lift has length, set down to the end when
 * the set-down has.
 */
function window(
  phases: IAutoMovieMotionHumanPhases<Instant>,
): Pick<
  IAutoMovieMotionHumanBearing.ICouple<Instant>,
  "phases" | "from" | "to" | "reach" | "back"
> {
  return {
    phases,
    from: "held",
    to: "setDown",
    ...(phases.at("held") > phases.at("start") ? { reach: "start" } : {}),
    ...(phases.at("end") > phases.at("setDown") ? { back: "end" } : {}),
  };
}

/*
 * The other side's carry for a second helper, refused for a carry with none.
 */
function paired(
  carry: IAutoMovieMotionHumanCarried.Carry,
  helper: string,
  axis: "with" | "beside",
): IAutoMovieMotionHumanCarried.Carry {
  const other: IAutoMovieMotionHumanCarried.Carry | undefined =
    HumanCarriedCoupling.PAIRED[carry];
  if (other === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: helper,
      feasible: {
        kind: "alternatives",
        values: Object.keys(HumanCarriedCoupling.PAIRED),
      },
      reason: `a second helper takes the other side of a carry that has one, and the ${carry} has none`,
      fix: "choose a carry with another side, or no second helper",
    });
  return other;
}
