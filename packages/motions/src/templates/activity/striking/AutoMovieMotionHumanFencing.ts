import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieResult,
} from "@automovie/interface";

import { playBladeAttack } from "../../../internal/striking-blade/playBladeAttack";
import { playBladeGuard } from "../../../internal/striking-blade/playBladeGuard";
import { AutoMovieMotionHumanHousehold } from "../../everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanLocomotion } from "../../locomotion/walking/AutoMovieMotionHumanLocomotion";

/** A prepared action, or the findings with any admitted motion. */
type Outcome = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

/**
 * Fencing with a held blade in any school: its guards, cuts and thrusts, and how
 * an armed person travels and drops a weapon.
 *
 * `AutoMovieMotionHumanStrike` holds the footwork, the parries and the binds.
 * Place each beat at the `stroke` of the one before, or at a cut's `strokeEnd`,
 * so that the fencer goes on without lowering the blade.
 */
export namespace AutoMovieMotionHumanFencing {
  /** Travel with a held prop. */
  export interface IArmedTravel extends AutoMovieMotionHumanLocomotion.ITravel {
    /** The prop a hand already holds. */
    prop: string;
  }

  /**
   * Cross the stage with the weapon kept in the hand.
   *
   * @param context The occurrence holding the `prop`, with the route of
   *   {@link AutoMovieMotionHumanLocomotion.travel}.
   */
  export function armedTravel(
    context: IAutoMovieMotionHumanActionContext<IArmedTravel>,
  ): Outcome {
    return AutoMovieMotionHumanLocomotion.travel(context);
  }

  /**
   * Let a weapon fall from the hand.
   *
   * Events: `dropped` as the grip ends.
   *
   * @param context The occurrence holding the `prop` in `side`.
   */
  export function dropWeapon(
    context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IDropObject>,
  ): Outcome {
    return AutoMovieMotionHumanHousehold.dropObject(context);
  }

  /**
   * Take a named guard and hold it to the end.
   *
   * The German school's guards are `high` and `shoulder` (vom Tag), `ox` (Ochs),
   * `middle` (Pflug) and `low` (Alber). `hanging` and `tail` (Nebenhut) complete
   * the set.
   *
   * Events: `stroke` as the guard is set.
   *
   * @param context The occurrence holding the `blade`, with the `guard`, `middle`
   *   when absent, and its `duration` in seconds.
   */
  export function guard(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordGuard.IParams>,
  ): Outcome {
    return playBladeGuard(context);
  }

  /**
   * Cut at the target along one of eight lines.
   *
   * `from` names where the cut comes from as the performer sees it: `forehand` is
   * the blade hand's side and `belowBackhand` a cut rising out of the scabbard. A
   * `feint` shows that share of the cut and withdraws it.
   *
   * Events: `strokeStart`, `stroke` as the edge meets the target, and `strokeEnd`.
   *
   * @param context The occurrence holding the `blade`, with the `target` and the
   *   line, `above` when absent.
   */
  export function cut(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.ICut>,
  ): Outcome {
    return playBladeAttack({
      ...context,
      params: { ...context.params, from: context.params.from ?? "above" },
    });
  }

  /**
   * Thrust the point at the target.
   *
   * The body goes with it as `advance` says, or by a step when the arm falls
   * short. A `parried` thrust stops where the parry meets it.
   *
   * Events: `strokeStart`, `stroke` as the point meets the target, and
   * `strokeEnd`.
   *
   * @param context The occurrence holding the `blade`, with the `target`.
   */
  export function thrust(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.IAttack>,
  ): Outcome {
    return playBladeAttack(context);
  }
}
