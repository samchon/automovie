import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BAR_HANG } from "../../../internal/exercise-bar/BAR_HANG";
import { BAR_POSES } from "../../../internal/exercise-bar/BAR_POSES";
import type { IBarRepetition } from "../../../internal/exercise-bar/IBarRepetition";
import type { IBarStance } from "../../../internal/exercise-bar/IBarStance";
import { barStances } from "../../../internal/exercise-bar/barStances";
import { admitHumanNumericRange } from "../../../internal/human-refusal-diagnostics/admitHumanNumericRange";
import { compileMotionSequence } from "../../../internal/motion-compiler/composition/compileMotionSequence";
import { withContactWarnings } from "../../../internal/partner-contact/withContactWarnings";
import type { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";

/**
 * Bar exercises over the hang planner ({@link AutoMovieMotionHumanBase.hang}):
 * pull-ups and chin-ups on an overhead bar, knee raises hanging from it or
 * supported on parallel bars, and dips.
 */
export namespace AutoMovieMotionHumanBar {
  /** A set on one overhead bar. */
  export interface IOverhead {
    /**
     * The bar's site, its +X along the bar. Stand under it facing its +Z;
     * the left hand takes the +X side.
     */
    bar: IAutoMovieMotionFrameTargetSite;

    /**
     * Positive whole repetitions.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** Stay on the bar at the end, for another set to follow; drop and stand when absent. */
    stay?: boolean;
  }

  /** A pull-up set: overhand and wide, or underhand and close for a chin-up. */
  export interface IPullUp extends IOverhead {
    /** `overhand` for a pull-up, `underhand` for a chin-up; `overhand` when absent. */
    grip?: "overhand" | "underhand";
  }

  /** A set on two parallel bars. */
  export interface IParallel {
    /** The bar on the performer's left, standing between them facing along them. */
    left: IAutoMovieMotionFrameTargetSite;

    /** The bar on the performer's right. */
    right: IAutoMovieMotionFrameTargetSite;

    /**
     * Positive whole repetitions.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** Stay in the support at the end; drop and stand when absent. */
    stay?: boolean;
  }

  /**
   * Do a set of pull-ups or chin-ups on an overhead bar.
   *
   * From standing under the bar the hands take it with the feet still down
   * (`grip`), and the feet leave the floor into the dead hang (`hang`). On a
   * bar already held at entry the set starts in the hang. Each repetition
   * pulls the chin to the bar at `top<i>` and lowers to the hang at
   * `bottom<i>`, one-based. The overhand pull-up takes the bar 0.6 m wide
   * with the elbows out; the underhand chin-up takes it 0.4 m wide with the
   * elbows down in front. Unless `stay` is set the feet come down with the
   * hands still on (`landed`) and the hands let go at `stood`.
   *
   * Scenarios:
   * 1. A gym-floor lifter mounts, pulls three times and stays for knee raises.
   * 2. A member takes chin-ups from standing and drops back to the floor.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {Error} `parameter` on `count` when it is
   *   not a positive whole number, and `reach` as
   *   {@link AutoMovieMotionHumanBase.hang} when the bar is out of reach.
   * @mechanics delegated
   */
  export function pullUp(
    context: IAutoMovieMotionHumanActionContext<IPullUp>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { bar, grip, stay }: IPullUp = context.params;
    const repetitions: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
      "count",
      context.params.count,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
        whole: true,
      },
    );
    if (!repetitions.success) return repetitions;
    const count: number = repetitions.value;
    const under: boolean = grip === "underhand";
    return overhead(
      context,
      barStances.grips(bar, under ? 0.4 : 0.6),
      stay,
      {
        out: "top",
        back: "bottom",
        reached: under ? BAR_POSES.chinTop : BAR_POSES.pullTop,
        rest: BAR_POSES.hang,
        going: 1,
        coming: 1.5,
      },
      count,
    );
  }

  /**
   * Raise the knees while hanging from an overhead bar.
   *
   * The bar is taken as {@link pullUp} takes it, 0.6 m wide, or held from
   * entry. Each repetition draws the thighs up level at `raised<i>` and lets
   * them down at `lowered<i>`, a provisional second each way. The drop is
   * as {@link pullUp}'s.
   *
   * Scenarios:
   * 1. After pull-ups that stayed on the bar, two knee raises and a drop.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {Error} As {@link pullUp}.
   * @mechanics delegated
   */
  export function hangingKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IOverhead>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { bar, stay }: IOverhead = context.params;
    const repetitions: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
      "count",
      context.params.count,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
        whole: true,
      },
    );
    if (!repetitions.success) return repetitions;
    const count: number = repetitions.value;
    return overhead(
      context,
      barStances.grips(bar, 0.6),
      stay,
      knees(BAR_POSES.hang, BAR_POSES.hangKnees),
      count,
    );
  }

  /**
   * Do a set of dips on parallel bars.
   *
   * From standing between the bars the palms press on them (`grip`) and the
   * body rises into the straight-arm support (`support`). On bars already
   * held at entry the set starts in the support. Each repetition lowers the
   * body, leaning forward, until the elbows are square at `bottom<i>` and
   * presses back to `top<i>`, 1.5 s down and 1 s up (provisional). Unless
   * `stay` is set the feet come down with the palms still on (`landed`) and
   * the hands let go at `stood`.
   *
   * Scenarios:
   * 1. A gym-floor member mounts the dip station, dips four times and stays
   *    for a supported knee raise.
   *
   * @param context The standing or supported entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {Error} As {@link pullUp}.
   * @mechanics delegated
   */
  export function dip(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { left, right, stay }: IParallel = context.params;
    const repetitions: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
      "count",
      context.params.count,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
        whole: true,
      },
    );
    if (!repetitions.success) return repetitions;
    const count: number = repetitions.value;
    return parallel(
      context,
      barStances.presses(left, right),
      stay,
      {
        out: "bottom",
        back: "top",
        reached: BAR_POSES.dip,
        rest: BAR_POSES.support,
        going: 1.5,
        coming: 1,
      },
      count,
    );
  }

  /**
   * Raise the knees in the straight-arm support on parallel bars.
   *
   * The bars are taken as {@link dip} takes them, or held from entry. Each
   * repetition draws the thighs up level at `raised<i>` and lets them down
   * at `lowered<i>`, a provisional second each way. The drop is as
   * {@link dip}'s.
   *
   * Scenarios:
   * 1. After dips that stayed in the support, one knee raise and a drop.
   *
   * @param context The standing or supported entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {Error} As {@link pullUp}.
   * @mechanics delegated
   */
  export function supportedKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { left, right, stay }: IParallel = context.params;
    const repetitions: IAutoMovieResult<number, IAutoMovieMotionError, null> = admitHumanNumericRange(
      "count",
      context.params.count,
      {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
        whole: true,
      },
    );
    if (!repetitions.success) return repetitions;
    const count: number = repetitions.value;
    return parallel(
      context,
      barStances.presses(left, right),
      stay,
      knees(BAR_POSES.support, BAR_POSES.supportKnees),
      count,
    );
  }

  /** A knee raise's repetition from a resting posture. */
  function knees(
    rest: IBarRepetition["rest"],
    reached: IBarRepetition["reached"],
  ): IBarRepetition {
    return {
      out: "raised",
      back: "lowered",
      reached,
      rest,
      going: 1,
      coming: 1,
    };
  }

  /** A set hanging from an overhead bar. */
  function overhead(
    context: IAutoMovieMotionHumanActionContext,
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    stay: boolean | undefined,
    rep: IBarRepetition,
    count: number,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const held: boolean = barStances.held(context.entry);
    const feet: ReturnType<typeof soles> = soles(context, held, stay);
    if (feet?.success === false) return feet;
    const floor: IAutoMovieMotionHumanBase.IHold[] = feet?.value ?? [];
    return withContactWarnings(planned(context, [
      ...(held ? [] : barStances.mount(hands, floor, BAR_POSES.reach, BAR_POSES.hang, "hang")),
      ...barStances.repeat(hands, count, rep),
      ...(stay === true ? [] : barStances.dismount(hands, floor, BAR_POSES.reach)),
    ], stay, true), feet);
  }

  /** A set supported on two parallel bars. */
  function parallel(
    context: IAutoMovieMotionHumanActionContext,
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    stay: boolean | undefined,
    rep: IBarRepetition,
    count: number,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const held: boolean = barStances.held(context.entry);
    const feet: ReturnType<typeof soles> = soles(context, held, stay);
    if (feet?.success === false) return feet;
    const floor: IAutoMovieMotionHumanBase.IHold[] = feet?.value ?? [];
    return withContactWarnings(planned(context, [
      ...(held ? [] : barStances.mount(hands, floor, BAR_POSES.press, BAR_POSES.support, "support")),
      ...barStances.repeat(hands, count, rep),
      ...(stay === true ? [] : barStances.dismount(hands, floor, BAR_POSES.press)),
    ], stay, false), feet);
  }

  /**
   * The floor holds under both soles, read only when the set mounts from or
   * drops to the floor; none for a set held at entry that stays on the bars.
   */
  function soles(
    context: IAutoMovieMotionHumanActionContext,
    held: boolean,
    stay: boolean | undefined,
  ): IAutoMovieResult<IAutoMovieMotionHumanBase.IHold[], IAutoMovieMotionError, null> | undefined {
    if (held && stay === true) return undefined;
    const feet: IAutoMovieResult<[IAutoMovieVector3, IAutoMovieVector3], IAutoMovieMotionError, null> =
      sole(context);
    return feet.success
      ? { ...feet, value: barStances.feet(feet.value) }
      : feet;
  }

  /** Both soles where the entry stands them, world metres. */
  function sole(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<[IAutoMovieVector3, IAutoMovieVector3], IAutoMovieMotionError, null> {
    function at(
      site: string,
    ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
      return AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(
        0,
      );
    }
    const left: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
      at("soleLeft");
    const right: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
      at("soleRight");
    if (!left.success || !right.success) return withContactWarnings({
      success: false, value: null,
      errors: [...(left.success ? [] : left.errors), ...(right.success ? [] : right.errors)],
    }, left, right);
    const value: [IAutoMovieVector3, IAutoMovieVector3] = [
      left.value.position,
      right.value.position,
    ];
    return withContactWarnings({ success: true, value }, left, right);
  }

  /** Clock the stances, one fixed phase each, and hang the body through them. */
  function planned(
    context: IAutoMovieMotionHumanActionContext,
    stances: readonly IBarStance[],
    stay: boolean | undefined,
    isOverhead: boolean,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const last: string = stances.at(-1)!.event;
    const cuts: IAutoMovieMotionHumanPreparedCuts = {
      any: [
        {
          window: { start: last, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: [stay === true ? "grip" : "stanceFoot"],
        },
      ],
    };
    const authored: IAutoMovieResult<
      IAutoMovieMotionHumanPrepared,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPrepared | null
    > = prepareBarHang(context, {
      phases: [
        { name: "approach", length: stances[0]!.seconds, event: false, fixed: true },
        ...stances.map((
          { event }: IBarStance,
          i: number,
        ): IAutoMovieMotionHumanPhases.IPhase => ({
          name: event,
          length: stances[i + 1]?.seconds ?? 0,
          fixed: true,
        })),
      ],
    }, (): Omit<IAutoMovieMotionHumanBinding<string>, "clocks" | "summaries" | "lengths"> => ({
      operands: [{
        type: "hang",
        props: {
          stances: stances.map(
            (
              { event, stance }: IBarStance,
            ): IAutoMovieMotionHumanBase.IHangStance<string> => ({
              ...stance,
              time: event,
            }),
          ),
        },
      }],
      interrupts: cuts,
    }));
    if (!authored.success) return authored;
    if (stay !== true)
      return { ...authored, value: { ...authored.value, ends: { kind: "standing" } } };
    if (isOverhead)
      return { ...authored, value: { ...authored.value, ends: { kind: "hanging" } } };
    return authored;
  }

  /** Admit the stance clock, whose phases follow the set's stances, before fitting the hang. */
  const prepareBarHang: ReturnType<typeof compileMotionSequence<string>> =
    compileMotionSequence<string>(BAR_HANG);
}
