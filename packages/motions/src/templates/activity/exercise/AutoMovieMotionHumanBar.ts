import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { BAR_POSES } from "../../../internal/exercise-bar/BAR_POSES";
import type { IBarRepetition } from "../../../internal/exercise-bar/IBarRepetition";
import { barSet } from "../../../internal/exercise-bar/barSet";
import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

/**
 * Bar exercises: pull-ups and chin-ups on an overhead bar, knee raises hanging
 * from it or supported on parallel bars, and dips.
 */
export namespace AutoMovieMotionHumanBar {
  /** What every set states. */
  export interface ISet {
    /**
     * Positive whole repetitions.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * The hands already hold as the set is entered, as after a set that stayed;
     * the body mounts from standing when absent.
     */
    held?: boolean;

    /** Keep the hold at the end, for another set to follow; drop and stand when absent. */
    stay?: boolean;
  }

  /** A set on one overhead bar. */
  export interface IOverhead extends ISet {
    /**
     * The bar's site, its +X along the bar. Stand under it facing its +Z;
     * the left hand takes the +X side.
     */
    bar: IAutoMovieMotionFrameTargetSite;
  }

  /** A pull-up set: overhand and wide, or underhand and close for a chin-up. */
  export interface IPullUp extends IOverhead {
    /** `overhand` for a pull-up, `underhand` for a chin-up; `overhand` when absent. */
    grip?: "overhand" | "underhand";
  }

  /** A set on two parallel bars. */
  export interface IParallel extends ISet {
    /** The bar on the performer's left, standing between them facing along them. */
    left: IAutoMovieMotionFrameTargetSite;

    /** The bar on the performer's right. */
    right: IAutoMovieMotionFrameTargetSite;
  }

  /**
   * Do a set of pull-ups or chin-ups on an overhead bar.
   *
   * From standing under the bar the hands take it with the feet still down
   * (`grip`), and the feet leave the floor into the dead hang (`hang`). Each
   * repetition pulls the chin to the bar at `top<i>` and lowers to the hang at
   * `bottom<i>`, one-based, 1 s up and 1.5 s down (provisional). The overhand
   * pull-up takes the bar 0.6 m wide with the elbows out; the underhand
   * chin-up takes it 0.4 m wide with the elbows down in front. Unless `stay` is
   * set the feet come down with the hands still on (`landed`) and the hands let
   * go at `stood`.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The set.
   */
  export function pullUp(
    context: IAutoMovieMotionHumanActionContext<IPullUp>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const under: boolean = context.params.grip === "underhand";
    return overhead(context, under ? 0.4 : 0.6, {
      out: "top",
      back: "bottom",
      reached: under ? BAR_POSES.chinTop : BAR_POSES.pullTop,
      rest: BAR_POSES.hang,
      going: 1,
      coming: 1.5,
    });
  }

  /**
   * Raise the knees while hanging from an overhead bar.
   *
   * The bar is taken as {@link pullUp} takes it, 0.6 m wide. Each repetition
   * draws the thighs up level at `raised<i>` and lets them down at
   * `lowered<i>`, a provisional second each way. The drop is as {@link pullUp}'s.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The set.
   */
  export function hangingKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IOverhead>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return overhead(context, 0.6, knees(BAR_POSES.hang, BAR_POSES.hangKnees));
  }

  /**
   * Do a set of dips on parallel bars.
   *
   * From standing between the bars the palms press on them (`grip`) and the
   * body rises into the straight-arm support (`support`). Each repetition lowers
   * the body, leaning forward, until the elbows are square at `bottom<i>` and
   * presses back to `top<i>`, 1.5 s down and 1 s up (provisional). Unless
   * `stay` is set the feet come down with the palms still on (`landed`) and
   * the hands let go at `stood`.
   *
   * @param context The standing or supported entry and the set.
   * @returns The set.
   */
  export function dip(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return parallel(context, {
      out: "bottom",
      back: "top",
      reached: BAR_POSES.dip,
      rest: BAR_POSES.support,
      going: 1.5,
      coming: 1,
    });
  }

  /**
   * Raise the knees in the straight-arm support on parallel bars.
   *
   * The bars are taken as {@link dip} takes them. Each repetition draws the
   * thighs up level at `raised<i>` and lets them down at `lowered<i>`, a
   * provisional second each way. The drop is as {@link dip}'s.
   *
   * @param context The standing or supported entry and the set.
   * @returns The set.
   */
  export function supportedKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return parallel(context, knees(BAR_POSES.support, BAR_POSES.supportKnees));
  }

  /** A knee raise's repetition from a resting posture. */
  function knees(
    rest: IBarRepetition["rest"],
    reached: IBarRepetition["reached"],
  ): IBarRepetition {
    return { out: "raised", back: "lowered", reached, rest, going: 1, coming: 1 };
  }

  /** A set hanging from both hands, closed on the bar `width` metres apart. */
  function overhead(
    context: IAutoMovieMotionHumanActionContext<IOverhead>,
    width: number,
    rep: IBarRepetition,
  ): ReturnType<typeof barSet> {
    const { bar, count, held = false, stay = false }: IOverhead = context.params;
    return barSet(context, {
      hands: (["left", "right"] as const).map((side) => ({
        effector: { type: "hand", side },
        kind: "grip",
        target: {
          type: "offset",
          of: bar,
          transform: {
            position: { x: AutoMovieMotionCompiler.measure({ kind: "span", width, side }), y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      })),
      rep,
      count,
      held,
      stay,
      reach: BAR_POSES.reach,
      off: "hang",
    });
  }

  /** A set pressed up on a palm on each bar. */
  function parallel(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
    rep: IBarRepetition,
  ): ReturnType<typeof barSet> {
    const { left, right, count, held = false, stay = false }: IParallel =
      context.params;
    return barSet(context, {
      hands: [
        { effector: { type: "hand", side: "left" }, target: left, kind: "bear" },
        { effector: { type: "hand", side: "right" }, target: right, kind: "bear" },
      ],
      rep,
      count,
      held,
      stay,
      reach: BAR_POSES.press,
      off: "support",
    });
  }
}
