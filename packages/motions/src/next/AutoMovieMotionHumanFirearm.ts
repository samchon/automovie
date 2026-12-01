import { HUMAN_FIREARM_DRAW } from "../lexicon/presets/HUMAN_FIREARM_DRAW";
import { HUMAN_FIREARM_REACH_HOLSTER } from "../lexicon/presets/HUMAN_FIREARM_REACH_HOLSTER";
import { HUMAN_FIREARM_SURRENDER } from "../lexicon/presets/HUMAN_FIREARM_SURRENDER";
import type { IAutoMovieMotionHumanFirearm } from "@automovie/interface";

/**
 * Handling a firearm with the weapon as the effector: drawing it, presenting it
 * to an aim or a ready position, firing a shot, tracking a moving target and
 * holstering it.
 *
 * The firearm is a prop the hand holds (a handgun or a long gun, taken by its
 * `grip`); presenting and firing read the gun's `muzzle` and `sight` and aim
 * from the eye (a handgun) or the cheek (a long gun) unless the call names
 * another tip, edge or anchor. A shot is three actions in a chain:
 * `drawFirearm`, `presentFirearm` and `fireFirearm`. Presenting takes 0.9 s at
 * novice to 0.5 s at elite and a shot 0.42 s (press 0.1, rise 0.07, return
 * 0.25), all provisional.
 *
 * The presets are the constants of `AutoMovieMotionHumanFirearm` that the film
 * rows read: `REACH_HOLSTER` (the right palm held on the hip for 0.3 s),
 * `SURRENDER` (the hands raised for 2 s) and `DRAW` (the grip taken and the
 * weapon lifted 0.15 m clear with its bore continuing the forearm).
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `REACH_HOLSTER`: The reach holster preset: the right palm held on the right
 *   hip for 0.3 s, the reach for the holstered firearm.
 * - `SURRENDER`: The surrender preset: the hands raised and held for 2 s.
 * - `DRAW`: The draw preset: the holstered firearm taken by its grip and lifted
 *   0.15 m clear, its bore continuing the forearm.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanFirearm} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanFirearm {
  /**
   * The reach holster preset: the right palm held on the right hip for 0.3 s,
   * the reach for the holstered firearm. The `reachHolster` row of `Lexicon`
   * reads it, so the row and the preset share one value.
   */
  export const REACH_HOLSTER: IAutoMovieMotionHumanFirearm.IReachHolsterPreset =
    HUMAN_FIREARM_REACH_HOLSTER;

  /**
   * The surrender preset: the hands raised and held for 2 s. The `surrender`
   * row of `Lexicon` reads it, so the row and the preset share one value.
   */
  export const SURRENDER: IAutoMovieMotionHumanFirearm.ISurrenderPreset =
    HUMAN_FIREARM_SURRENDER;

  /**
   * The draw preset: the holstered firearm taken by its grip and lifted 0.15 m
   * clear, its bore continuing the forearm. The `draw` row of `WeaponFirearm`
   * reads it, so the row and the preset share one value.
   */
  export const DRAW: IAutoMovieMotionHumanFirearm.IDrawPreset =
    HUMAN_FIREARM_DRAW;
}
