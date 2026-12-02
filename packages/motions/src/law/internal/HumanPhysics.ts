import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBalance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../AutoMovieMotionHumanRefusal";
import { HumanPhysicsActionSecond } from "./HumanPhysicsActionSecond";
import { HumanPhysicsAdmitWindow } from "./HumanPhysicsAdmitWindow";
import { HumanPhysicsInvalid } from "./HumanPhysicsInvalid";
import { HumanPhysicsMissing } from "./HumanPhysicsMissing";

/*
 * The one reader of the balance option (`IAutoMovieMotionHumanBalance`): the
 * shift an action applies, by how much at a film second, and whether the audit
 * judges the body's balance over it. Absent on the params, none: a posed,
 * planted action computes no centre of mass and is not checked against gravity
 * unless its law stages a physical outcome
 * (`IAutoMovieMotionHumanActionLaw.physical`). Given, each field is the
 * caller's where given, else the law's recommendation
 * (`IAutoMovieMotionHumanActionLaw.balance`), and a field neither gives is
 * refused, naming it, except for the explicit weight and ramp defaults. Its
 * bounds are events, resolved as the scheduled instants are
 * (`AutoMovieMotionHumanPerformance.instant`). The law only asks for a correction where the
 * prepared window has positive weight.
 */
export namespace HumanPhysics {
  /*
   * An action's params as the option reads them: the balance, when given.
   */
  export interface IBalanced {
    /*
     * The balancing shift; none when absent.
     */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /*
   * An action's law as the option reads it.
   */
  export interface ILaw {
    /*
     * Whether the law's content is a staged physical outcome
     * (`IAutoMovieMotionHumanActionLaw.physical`).
     */
    physical?: boolean;

    /*
     * The law's recommended shift, every field set
     * (`IAutoMovieMotionHumanActionLaw.balance`); none when absent.
     */
    balance?: IAutoMovieMotionHumanBalance;
  }

  /*
   * An action as the audit reads it, a placed action also carrying its law and
   * params.
   */
  export interface ISpan extends IAutoMovieMotionHumanAuditMotion.ISpan {
    /*
     * The placed action's law, when the span is one.
     */
    law?: ILaw;

    /*
     * The placed action's params, when the span is one.
     */
    params?: IBalanced;
  }

  /*
   * A shift with its author bounds' names and admitted numeric terms.
   */
  export interface IShift {
    /*
     * The part moved to keep the centre of mass over the support.
     */
    by: IAutoMovieMotionHumanBalance.Part;

    /*
     * The share of the full shift applied, 0 to 1.
     */
    weight: number;

    /*
     * The instant it starts.
     */
    from: IAutoMovieMotionHumanBalance.IBound;

    /*
     * The instant it ends.
     */
    to: IAutoMovieMotionHumanBalance.IBound;

    /*
     * The blend durations in seconds, zero at each end if omitted.
     */
    ramp: IAutoMovieMotionHumanBalance.IRamp;
  }

  /*
   * The shift an action applies (`shift`), or none.
   */
  export type Shift = IShift | null;

  /*
   * An action's named events and duration are sufficient to resolve its own
   * bounds.
   */
  export interface ITiming extends Pick<
    IAutoMovieMotionHumanActionPlan,
    "end"
  > {
    /*
     * The events on that clock, in order and expressed as duration shares.
     */
    events: readonly IAutoMovieMotionEvent[];
  }

  /*
   * The duration and named events a correction can read from its clock.
   */
  export type IClock = Pick<IAutoMovieMotionClock, "end" | "events">;

  /*
   * Name the requested part when the action cannot balance it on its actual
   * supports.
   */
  export function unsupported(
    part: IAutoMovieMotionHumanBalance.Part,
    reason: string,
  ): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "balance.by",
      value: part,
      feasible: null,
      reason,
      fix: "choose a supported balancing part or omit balance",
    });
  }

  /*
   * Admit absent and zero-weight requests on a planner whose contact
   * constraints own all movable parts.
   */
  export function fixed(params: IBalanced, reason: string, law?: ILaw): void {
    const request: Shift = shift(params, law);
    if (request !== null && request.weight > 0) unsupported(request.by, reason);
  }

  /*
   * Only a planner which received the option declares its result, including an
   * explicitly inactive window.
   */
  export function declared(
    params: IBalanced,
    window: IAutoMovieMotionHumanBalance.Window,
  ): Pick<IAutoMovieMotionHumanActionPlan, "balanceWindow"> {
    return params.balance === undefined ? {} : { balanceWindow: window };
  }

  /*
   * A candidate interval of a placed span, in film seconds.
   */
  export interface IJudgedInterval {
    /*
     * The second it starts at.
     */
    start: number;
    /*
     * The second it ends at.
     */
    end: number;
  }

  /*
   * A signed distance along the requested direction, or null if its line misses
   * the support hull.
   */
  export type SupportOffset = number | null;

  /*
   * Project the centre onto the closest part of its support hull reachable
   * along a horizontal unit direction. A point already inside moves zero.
   */
  export function prepareSupportOffset(): (
    support: IAutoMovieMotionHumanBalance.ISupport,
    direction: IAutoMovieVector3,
  ) => SupportOffset {
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (
      support: IAutoMovieMotionHumanBalance.ISupport,
      direction: IAutoMovieVector3,
    ): SupportOffset => {
      const hull: IAutoMovieVector3[] = hullOf(support.points);
      if (hull.length < 3) return null;
      let from: number = -Infinity;
      let to: number = Infinity;
      for (let i: number = 0; i < hull.length; ++i) {
        const a: IAutoMovieVector3 = hull[i]!;
        const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const offset: number =
          dx * (support.centre.z - a.z) - dz * (support.centre.x - a.x);
        const slope: number = dx * direction.z - dz * direction.x;
        if (slope > 0) from = Math.max(from, -offset / slope);
        else if (slope < 0) to = Math.min(to, -offset / slope);
        else if (offset < 0) return null;
      }
      return from <= to ? Math.max(from, Math.min(0, to)) : null;
    };
  }

  /*
   * The shift an action applies: none when its params give no balance; given,
   * each field the caller's where given, else the law's.
   * Parameter params: The action's params; none when absent.
   * Parameter law: The action's law; it recommends none when absent.
   * Returns: The shift, or null for none.
   * When a part or bound is missing, or a supplied term
   * is outside its domain.
   */
  export function shift(params?: IBalanced, law?: ILaw): Shift {
    const given: IAutoMovieMotionHumanBalance | undefined = params?.balance;
    if (given === undefined) return null;
    const recommended: IAutoMovieMotionHumanBalance = law?.balance ?? {};
    const by: IAutoMovieMotionHumanBalance.Part | undefined =
      given.by ?? recommended.by;
    const weight: number = given.weight ?? recommended.weight ?? 1;
    const from: IAutoMovieMotionHumanBalance.IBound | undefined =
      given.from ?? recommended.from;
    const to: IAutoMovieMotionHumanBalance.IBound | undefined =
      given.to ?? recommended.to;
    const ramp: IAutoMovieMotionHumanBalance.IRamp = given.ramp ??
      recommended.ramp ?? { in: 0, out: 0 };
    if (by === undefined) throw HumanPhysicsMissing("by");
    if (from === undefined) throw HumanPhysicsMissing("from");
    if (to === undefined) throw HumanPhysicsMissing("to");
    if (by !== "hips" && by !== "trunk")
      throw HumanPhysicsInvalid("by", by, "name hips or trunk");
    if (weight < 0 || weight > 1)
      throw HumanPhysicsInvalid("weight", weight, "give a weight from 0 to 1");
    if (ramp.in < 0)
      throw HumanPhysicsInvalid(
        "ramp.in",
        ramp.in,
        "give a nonnegative duration in seconds",
      );
    if (ramp.out < 0)
      throw HumanPhysicsInvalid(
        "ramp.out",
        ramp.out,
        "give a nonnegative duration in seconds",
      );
    return { by, weight, from: { ...from }, to: { ...to }, ramp: { ...ramp } };
  }

  /*
   * Resolve a requested window once for all evaluations of the placed plan. The
   * law's own events use its plan clock and other anchors use film seconds.
   */
  export function prepare(
    params: IBalanced,
    law: ILaw,
    offset: number,
    timing: ITiming,
    resolve?: IAutoMovieMotionHumanActionContext.Instant,
  ): IAutoMovieMotionHumanBalance.Window {
    return prepareWindow(shift(params, law), offset, timing, resolve);
  }

  /*
   * Borrow a named clock, materializing its events only if a positive request
   * names a local event.
   */
  export function fromClock(
    params: IBalanced,
    law: ILaw,
    offset: number,
    clock: IClock,
    resolve?: IAutoMovieMotionHumanActionContext.Instant,
  ): IAutoMovieMotionHumanBalance.Window {
    const timing: ITiming = { end: clock.end, events: [] };
    return prepareWindow(
      shift(params, law),
      offset,
      timing,
      resolve,
      (): readonly IAutoMovieMotionEvent[] => clock.events(),
    );
  }

  /*
   * The needed shift's weight at one action second. Only the active edge's
   * minimum-jerk polynomial is evaluated. Overlapping ramps are shortened
   * proportionally, so the two eased edges meet at full weight.
   */
  export function prepareWeightAt(
    window: IAutoMovieMotionHumanBalance.Window,
  ): (t: number) => number {
    if (window === null) return (): number => 0;
    const { start: start, end: end, phase, weight }: NonNullable<IAutoMovieMotionHumanBalance.Window> =
      window;
    const rise: number = window.ramp.in;
    const fall: number = window.ramp.out;
    return (t: number): number => {
      if (t < start || end <= t) return 0;
      if (phase !== undefined && (t < phase.start || phase.end <= t)) return 0;
      const into: number = t - start;
      const out: number = end - t;
      if (into < rise)
        return (
          weight * AutoMovieEngineMotionSampling.minimumJerkShare(into / rise)
        );
      if (out < fall)
        return (
          weight * AutoMovieEngineMotionSampling.minimumJerkShare(out / fall)
        );
      return weight;
    };
  }

  /*
   * Does any instant of an action-local interval, its start in and its end out,
   * or the one instant of a touch carry a positive requested weight?
   */
  export function prepareIntersects(
    window: IAutoMovieMotionHumanBalance.Window,
  ): (start: number, end: number) => boolean {
    if (window === null) return (): boolean => false;
    const requested: IAutoMovieMotionHumanBalance.IInterval =
      window.phase ?? window;
    const weightAt: (t: number) => number = prepareWeightAt(window);
    return (start: number, end: number): boolean => {
      const shared: { start: number; end: number } = {
        start: Math.max(start, requested.start, window.start),
        end: Math.min(end, requested.end, window.end),
      };
      return (
        shared.start < shared.end ||
        (shared.start === shared.end && weightAt(shared.start) > 0)
      );
    };
  }

  /*
   * Limit the requested correction to a support phase while preserving the
   * author's easing origins.
   */
  export function prepareDuring(
    window: IAutoMovieMotionHumanBalance.Window,
  ): (start: number, end: number) => IAutoMovieMotionHumanBalance.Window {
    if (window === null) return (): null => null;
    const requested: IAutoMovieMotionHumanBalance.IInterval =
      window.phase ?? window;
    const intersects: (start: number, end: number) => boolean =
      prepareIntersects(window);
    return (
      start: number,
      end: number,
    ): IAutoMovieMotionHumanBalance.Window => {
      if (!intersects(start, end)) return null;
      const phase: IAutoMovieMotionHumanBalance.IInterval = {
        start: Math.max(requested.start, start),
        end: Math.min(requested.end, end),
      };
      return phase.start === window.start && phase.end === window.end
        ? window
        : { ...window, phase };
    };
  }

  /*
   * A bound as the scheduled instants name theirs: the event of the action or
   * cue it names, this action's when it names none.
   * Parameter bound: The bound.
   * Parameter own: This action's id (`IAutoMovieMotionHumanSegment.id`).
   * Returns: The scheduled instant the performance resolves.
   */
  export function instant(
    bound: IAutoMovieMotionHumanBalance.IBound,
    own: string,
  ): AutoMovieMotionHumanScheduledInstant {
    return {
      of: bound.of ?? own,
      event: bound.event,
      ...(bound.index === undefined ? {} : { index: bound.index }),
      ...(bound.offset === undefined ? {} : { offset: bound.offset }),
    };
  }

  /*
   * Whether the audit judges the body's balance over an action: the span says
   * so (`IAutoMovieMotionHumanAuditMotion.ISpan.physical`), or, for a placed
   * action read as a span, its law stages a physical outcome or it applies a
   * shift.
   * Parameter span: The action as the audit reads it.
   * Returns: Whether its balance is judged over any of the action, and the
   * reader of whether it is at a film second.
   * As `shift` does.
   */
  export function prepareJudged(span: ISpan): IJudged {
    const physical: IAutoMovieMotionHumanActionPlan["physicalWindow"] =
      span.plan.physicalWindow;
    const staged: boolean = span.law?.physical === true;
    const window: IAutoMovieMotionHumanBalance.Window | undefined =
      span.plan.balanceWindow;
    const start: number = span.entryTime - span.offset;
    const end: number = span.end - span.offset;
    const weightAt: (t: number) => number = prepareWeightAt(window ?? null);
    return {
      any:
        span.physical !== undefined
          ? span.physical
          : (staged &&
              (physical === undefined ||
                (physical !== null &&
                  physical.start < end &&
                  start < physical.end))) ||
            (window !== undefined && prepareIntersects(window)(start, end)),
      at: (t: number): boolean => {
        if (t < span.entryTime || span.end <= t) return false;
        if (span.physical !== undefined) return span.physical;
        const local: number = t - span.offset;
        if (
          staged &&
          (physical === undefined ||
            (physical !== null &&
              physical.start <= local &&
              local < physical.end))
        )
          return true;
        return weightAt(local) > 0;
      },
    };
  }

  /*
   * Whether an action's balance is judged.
   */
  export interface IJudged {
    /*
     * Whether it is over any of the action.
     */
    any: boolean;

    /*
     * Whether it is at a film second.
     */
    at(t: number): boolean;
  }

  /*
   * The parts of the placed span that can contribute to a balance audit.
   * `judged` still checks the precise weight at the individual sample.
   */
  export function intervals(span: ISpan): IJudgedInterval[] {
    const physical:
      | IAutoMovieMotionHumanActionPlan.IPhysicalWindow
      | null
      | undefined =
      span.law?.physical === true ? span.plan.physicalWindow : null;
    const balance: IAutoMovieMotionHumanBalance.Window | undefined =
      span.plan.balanceWindow;
    if (span.physical === false) return [];
    if (span.physical === true || physical === undefined)
      return [{ start: span.entryTime, end: span.end }];
    const result: IJudgedInterval[] = [];
    for (const local of [physical, balance?.phase ?? balance]) {
      if (local === null || local === undefined) continue;
      const start: number = Math.max(span.entryTime, span.offset + local.start);
      const end: number = Math.min(span.end, span.offset + local.end);
      if (start <= end) result.push({ start, end });
    }
    return result;
  }
}

/*
 * Resolve the opening before asking a named clock for a closing event.
 */
function prepareWindow(
  active: HumanPhysics.Shift,
  offset: number,
  timing: HumanPhysics.ITiming,
  resolve: IAutoMovieMotionHumanActionContext.Instant | undefined,
  clockEvents?: () => readonly IAutoMovieMotionEvent[],
): IAutoMovieMotionHumanBalance.Window {
  if (active === null || active.weight === 0) return null;
  const opening: HumanPhysicsActionSecond.Bound = HumanPhysicsActionSecond(
    active.from,
    "from",
    offset,
    timing,
    resolve,
  );
  const events: readonly IAutoMovieMotionEvent[] | undefined =
    opening.kind === "events" ? clockEvents?.() : undefined;
  const start: number =
    opening.kind === "second"
      ? opening.value
      : opening.read(events ?? timing.events);
  const closing: HumanPhysicsActionSecond.Bound = HumanPhysicsActionSecond(
    active.to,
    "to",
    offset,
    timing,
    resolve,
  );
  const end: number =
    closing.kind === "second"
      ? closing.value
      : closing.read(events ?? clockEvents?.() ?? timing.events);
  if (end < start)
    throw HumanPhysicsInvalid("to", end, "end at or after the opening bound");
  if (end < 0 || timing.end < start) return null;
  return HumanPhysicsAdmitWindow(active, start, end);
}
