import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { playDisarm } from "../../../internal/hostage/playDisarm";
import { playHostageHeld } from "../../../internal/hostage/playHostageHeld";
import { playHostageHold } from "../../../internal/hostage/playHostageHold";
import { playYieldWeapon } from "../../../internal/hostage/playYieldWeapon";

/**
 * Hostage action templates: a weapon taken from a partner and given up, and a
 * hostage held from behind and walked backward.
 */
export namespace AutoMovieMotionHumanHostage {
  /**
   * Take a knife or a handgun from a resisting partner.
   *
   * The taking hand closes on the armed wrist, and the other on the armed forearm
   * (a knife) or the pistol's `slide` site (a handgun). The taking hand keeps the
   * weapon. Place this before the partner's `yieldWeapon`, which reads it by its
   * anchor.
   *
   * The staging follows the Society of American Fight Directors
   * (https://www.safd.org/): a rehearsed prop transfer.
   *
   * Events: `gripped`, `taken` (decisive).
   *
   * @param context The occurrence, with the partner, the weapon and its kind.
   * @returns The prepared disarm.
   */
  export function disarm(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playDisarm(context);
  }

  /**
   * Be disarmed: the armed forearm turns with the defender's lever, and the hand
   * opens as the defender takes the weapon.
   *
   * It follows the defender's own instants, which `of` names. The forearm's 70
   * degrees of twist are authored, from no study.
   *
   * Events: `gripped`, `released` (decisive).
   *
   * @param context The occurrence, with the defender, its disarm and the weapon.
   * @returns The prepared yield.
   */
  export function yieldWeapon(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IYield>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playYieldWeapon(context);
  }

  /**
   * Hold a hostage from behind, with or without a weapon presented, and walk
   * backward with them.
   *
   * The free forearm lies across the hostage's chest or neck, and the weapon's
   * point stays at a region from `held` to `loosed`. Place this before the
   * hostage's `held`, which reads it by its anchor.
   *
   * Events: `held` (decisive), `loosed`, and the walk's steps.
   *
   * @param context The occurrence, with the hostage, the arm, the weapon and the
   *   walk.
   * @returns The prepared hold.
   */
  export function hold(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHostageHold(context);
  }

  /**
   * Be the hostage of a hold: keep the posture and step with the holder until let
   * go.
   *
   * It follows the holder's own instants and steps, which `of` names.
   *
   * Events: `held` (decisive), `loosed`.
   *
   * @param context The occurrence, with the holder and its hold.
   * @returns The prepared hostage.
   */
  export function held(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IHeld>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playHostageHeld(context);
  }
}
