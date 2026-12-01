import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanArchery,
  IAutoMovieMotionHumanLasso,
} from "@automovie/interface";

import { HumanLasso as HumanLassoSource } from "../lexicon/internal/HumanLasso";
import { HUMAN_ARCHERY_PRESENT_BOW } from "../lexicon/presets/HUMAN_ARCHERY_PRESENT_BOW";
import { HUMAN_ARCHERY_THROW_JAVELIN } from "../lexicon/presets/HUMAN_ARCHERY_THROW_JAVELIN";
import { HUMAN_ARCHERY_THROW_KNIFE } from "../lexicon/presets/HUMAN_ARCHERY_THROW_KNIFE";

/**
 * Archery and the thrown weapons: taking and nocking an arrow, presenting and
 * drawing a bow, loosing it, spanning, presenting and shooting a crossbow,
 * throwing a weapon and swinging a lasso.
 *
 * The shared grasp and placement laws take the inert prop from its slot to a
 * moving socket (the quiver's slot site, the bow's `nock` socket). The release
 * laws can hand the prop off to a scene-authored animation carrier on a film
 * cue (`IAutoMovieMotionHumanLexiconArcheryParams.IContinuation`). The family
 * fixes no draw time, hold time or arrow speed: the pick up, put down and
 * operate laws time the actions, and the flight belongs to the carrier.
 *
 * The presets are the constants of `AutoMovieMotionHumanArchery` that the rows
 * read: `PRESENT_BOW` (the bow held out in one hand from the face along the
 * line from its `nock`, the bow arm extended), `THROW_JAVELIN` (the javelin and
 * the spear thrown overarm at the middle of the elite release angles Campos,
 * Brizuela and Ramon 2004 measured, 27.7 to 40.1 degrees, 33.9 degrees, the
 * shaft along its velocity) and `THROW_KNIFE` (overarm, spinning whole half
 * turns to the target).
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `PRESENT_BOW`: The present bow preset: the bow held out in one hand with the
 *   line of aim from the face, its `rest` as the point the line from `nock`
 *   passes through, the bow arm extended.
 * - `THROW_JAVELIN`: The throw javelin preset: a javelin or a spear thrown
 *   overarm at the middle of the elite release angles Campos, Brizuela and
 *   Ramon (2004) measured at the 1999 World Championships (27.7 to 40.1
 *   degrees), 33.9 degrees, the shaft along its velocity.
 * - `THROW_KNIFE`: The throw knife preset: a knife thrown overarm and spinning
 *   whole half turns over the flight to the target.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `lasso`: Rope from the saddle (`IAutoMovieMotionHumanLasso`): carried on the
 *   saddle, the rider's wrist circles over the right shoulder, one turn per
 *   stride of the horse's own stride cue (or per second); the hand takes the
 *   turn its arm strains least in, and the held lariat goes where the hand
 *   holds it (`StrikingHeld`); at the release the wrist reaches out toward the
 *   target and the lariat is launched so its loop's centre flies the projectile
 *   that meets the target's contact at the catch; with a dally the hand then
 *   circles the horn its turns and holds there.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanArchery} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanArchery {
  /**
   * Rope from the saddle (`IAutoMovieMotionHumanLasso`): carried on the saddle,
   * the rider's wrist circles over the right shoulder, one turn per stride of
   * the horse's own stride cue (or per second); the hand takes the turn its arm
   * strains least in, and the held lariat goes where the hand holds it
   * (`StrikingHeld`); at the release the wrist reaches out toward the target
   * and the lariat is launched so its loop's centre flies the projectile that
   * meets the target's contact at the catch; with a dally the hand then circles
   * the horn its turns and holds there. Register `HumanLasso` to use it.
   */
  export const lasso: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLasso> =
    HumanLassoSource;

  /**
   * The present bow preset: the bow held out in one hand with the line of aim
   * from the face, its `rest` as the point the line from `nock` passes through,
   * the bow arm extended. The `presentBow` row of `HumanArchery` reads it, so
   * the row and the preset share one value.
   */
  export const PRESENT_BOW: IAutoMovieMotionHumanArchery.IPresentBowPreset =
    HUMAN_ARCHERY_PRESENT_BOW;

  /**
   * The throw javelin preset: a javelin or a spear thrown overarm at the middle
   * of the elite release angles Campos, Brizuela and Ramon (2004) measured at
   * the 1999 World Championships (27.7 to 40.1 degrees), 33.9 degrees, the
   * shaft along its velocity. The `throwJavelin` and `throwSpear` rows of
   * `HumanThrownWeapon` read it, so the row and the preset share one value.
   */
  export const THROW_JAVELIN: IAutoMovieMotionHumanArchery.IJavelinPreset =
    HUMAN_ARCHERY_THROW_JAVELIN;

  /**
   * The throw knife preset: a knife thrown overarm and spinning whole half
   * turns over the flight to the target. The `throwKnife` row of
   * `HumanThrownWeapon` reads it, so the row and the preset share one value.
   */
  export const THROW_KNIFE: IAutoMovieMotionHumanArchery.IKnifePreset =
    HUMAN_ARCHERY_THROW_KNIFE;
}
