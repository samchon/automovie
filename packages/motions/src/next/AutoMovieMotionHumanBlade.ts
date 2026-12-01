import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBlade,
  IAutoMovieMotionHumanLanceCouch,
  IAutoMovieMotionHumanSabre,
} from "@automovie/interface";

import { HumanLanceCouch as HumanLanceCouchSource } from "../lexicon/internal/HumanLanceCouch";
import { HumanSabre as HumanSabreSource } from "../lexicon/internal/HumanSabre";
import { HUMAN_BLADE_ADVANCE } from "../lexicon/presets/HUMAN_BLADE_ADVANCE";
import { HUMAN_BLADE_BEAT } from "../lexicon/presets/HUMAN_BLADE_BEAT";
import { HUMAN_BLADE_BIND } from "../lexicon/presets/HUMAN_BLADE_BIND";
import { HUMAN_BLADE_CLUB_STRIKE } from "../lexicon/presets/HUMAN_BLADE_CLUB_STRIKE";
import { HUMAN_BLADE_CLUB_SWING } from "../lexicon/presets/HUMAN_BLADE_CLUB_SWING";
import { HUMAN_BLADE_FEINT } from "../lexicon/presets/HUMAN_BLADE_FEINT";
import { HUMAN_BLADE_RELOAD } from "../lexicon/presets/HUMAN_BLADE_RELOAD";
import { HUMAN_BLADE_RETREAT } from "../lexicon/presets/HUMAN_BLADE_RETREAT";
import { HUMAN_BLADE_TRAVERSE } from "../lexicon/presets/HUMAN_BLADE_TRAVERSE";
import { HUMAN_BLADE_VOID_STEP } from "../lexicon/presets/HUMAN_BLADE_VOID_STEP";

/**
 * Fighting with a blade: the sword guard, the cut, thrust, parry and taken
 * laws, the sabre and the couched lance.
 *
 * Every attack keeps the blade timing of `IAutoMovieMotionHumanSword`: a thrust
 * reaches contact on a point speed of 2.6 m/s at novice to 3.2 m/s at elite and
 * a cut on an edge speed of 6 to 10 m/s, a path of 0.8 m taking 0.47 s at elite
 * for a thrust. A bind holds the parry for a second (provisional); a footwork
 * step takes one stance step, 0.35 s at the reference hip. The composition
 * gives the held blade (`blade`, a sword prop the hand picked up) and the
 * target; with neither, the law is a solo drill of the bare hand.
 *
 * The presets are the constants of `AutoMovieMotionHumanBlade` that the film
 * rows of `Lexicon` and `WeaponMelee` read: the footwork steps (`ADVANCE`,
 * `RETREAT`, `TRAVERSE`, `VOID_STEP`), the parry holds (`BEAT`, `BIND`), the
 * feint (`FEINT`), the club blows (`CLUB_SWING`, `CLUB_STRIKE`) and the reload
 * (`RELOAD`).
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `ADVANCE`: The advance preset: one step forward with the stance kept, the
 *   footwork of an advance.
 * - `RETREAT`: The retreat preset: one step back with the stance kept, the
 *   footwork of a retreat.
 * - `TRAVERSE`: The traverse preset: one step to the left with the stance kept,
 *   the footwork of a traverse.
 * - `VOID_STEP`: The void step preset: one step back with the stance kept, the
 *   step that leaves the line of an attack.
 * - `BEAT`: The beat preset: a parry that is not held: the blade strikes the
 *   opponent's blade aside and does not stay on it.
 * - `BIND`: The bind preset: a parry held for one second (provisional): the blade
 *   stays on the opponent's blade.
 * - `FEINT`: The feint preset: a cut carried to half its delivery (provisional)
 *   and withdrawn.
 * - `CLUB_SWING`: The club swing preset: a club or a bat swung level from the
 *   blade hand's side, its striking contact the tip.
 * - `CLUB_STRIKE`: The club strike preset: a club or a baton brought down from
 *   above, its striking contact the tip.
 * - `RELOAD`: The reload preset: the support hand's palm pressed once at the
 *   place the composition names (the pistol's `magazine` contact).
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `sabre`: A sabre's slope and engage from the saddle
 *   (`IAutoMovieMotionHumanSabre`): carried on the seat contact, the right hand
 *   closes on the held sabre's grip and is placed by the sabre's own geometry
 *   (`StrikingHeld`) at stations laid from the right shoulder joint.
 * - `lanceCouch`: A lance couched and lowered to a skill-at-arms target from the
 *   saddle (`IAutoMovieMotionHumanLanceCouch`): carried on the seat contact,
 *   the right hand holds the lance by its grip with the upper arm out and down
 *   from the shoulder, the shaft along the travel at the grasp's angle to the
 *   forearm, and the left holds both reins at their middle.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanBlade} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanBlade {
  /**
   * A sabre's slope and engage from the saddle (`IAutoMovieMotionHumanSabre`):
   * carried on the seat contact, the right hand closes on the held sabre's grip
   * and is placed by the sabre's own geometry (`StrikingHeld`) at stations laid
   * from the right shoulder joint. At the slope the upper arm hangs and the
   * forearm lies level forward, the hand in front of the elbow holding the
   * blade upright with the edge forward, and the grip is loosened: the blade
   * turns in the hand about the grip (the grip window's in-hand motion) until
   * its back rests on the front of the right shoulder, point up and a little
   * back, edge forward, as the historical slope carries it with the hilt
   * pivoting between the thumb and the fingers; at the charge the fingers close
   * back to the full grip and the hand comes to the engage, the ox's raised
   * hilt about the shoulder turned toward the line with the point leading along
   * it. The left hand holds both reins at their middle. A charge cue brings the
   * slope to the engage after the rider's warned reaction over `transition`
   * seconds by a minimum-jerk path in the seat frame; the grip stays closed
   * throughout. Register `sabre` to use it.
   */
  export const sabre: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSabre> =
    HumanSabreSource;

  /**
   * A lance couched and lowered to a skill-at-arms target from the saddle
   * (`IAutoMovieMotionHumanLanceCouch`): carried on the seat contact, the right
   * hand holds the lance by its grip with the upper arm out and down from the
   * shoulder, the shaft along the travel at the grasp's angle to the forearm,
   * and the left holds both reins at their middle. The strike is the first
   * frame at which a carriage lays the lance's point on the target's own point,
   * read in the moving seat frame: the grip one lance length from the target
   * within the arm's reach, the forearm at the grasp's angle to the shaft; over
   * `lower` seconds before it the hand comes down to that carriage and the
   * shaft onto the line to the target by a minimum-jerk path between two
   * carriages laid from the arm's own line (the hand continuing the forearm,
   * the shaft at the grasp's angle to it, the elbow one upper arm from the
   * shoulder), the point meets the target at the strike, the target is set on
   * the lance's point from then, and over `lower` seconds after it the lance
   * comes back to the couch. Register `HumanLanceCouch` to use it.
   */
  export const lanceCouch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLanceCouch> =
    HumanLanceCouchSource;

  /**
   * The advance preset: one step forward with the stance kept, the footwork of
   * an advance. The `advance` row of `Lexicon` reads it, so the row and the
   * preset share one value.
   */
  export const ADVANCE: IAutoMovieMotionHumanBlade.IFootworkPreset =
    HUMAN_BLADE_ADVANCE;

  /**
   * The retreat preset: one step back with the stance kept, the footwork of a
   * retreat. The `retreat` row of `Lexicon` reads it, so the row and the preset
   * share one value.
   */
  export const RETREAT: IAutoMovieMotionHumanBlade.IFootworkPreset =
    HUMAN_BLADE_RETREAT;

  /**
   * The traverse preset: one step to the left with the stance kept, the
   * footwork of a traverse. The `traverse` row of `Lexicon` reads it, so the
   * row and the preset share one value.
   */
  export const TRAVERSE: IAutoMovieMotionHumanBlade.IFootworkPreset =
    HUMAN_BLADE_TRAVERSE;

  /**
   * The void step preset: one step back with the stance kept, the step that
   * leaves the line of an attack. The `voidStep` row of `Lexicon` reads it, so
   * the row and the preset share one value.
   */
  export const VOID_STEP: IAutoMovieMotionHumanBlade.IFootworkPreset =
    HUMAN_BLADE_VOID_STEP;

  /**
   * The beat preset: a parry that is not held: the blade strikes the opponent's
   * blade aside and does not stay on it. The `beat` row of `Lexicon` reads it,
   * so the row and the preset share one value.
   */
  export const BEAT: IAutoMovieMotionHumanBlade.IHoldPreset = HUMAN_BLADE_BEAT;

  /**
   * The bind preset: a parry held for one second (provisional): the blade stays
   * on the opponent's blade. The `bind` row of `Lexicon` reads it, so the row
   * and the preset share one value.
   */
  export const BIND: IAutoMovieMotionHumanBlade.IHoldPreset = HUMAN_BLADE_BIND;

  /**
   * The feint preset: a cut carried to half its delivery (provisional) and
   * withdrawn. The `feint` row of `Lexicon` reads it, so the row and the preset
   * share one value.
   */
  export const FEINT: IAutoMovieMotionHumanBlade.IFeintPreset =
    HUMAN_BLADE_FEINT;

  /**
   * The club swing preset: a club or a bat swung level from the blade hand's
   * side, its striking contact the tip. The `clubSwing` row of `WeaponMelee`
   * reads it, so the row and the preset share one value.
   */
  export const CLUB_SWING: IAutoMovieMotionHumanBlade.IClubPreset =
    HUMAN_BLADE_CLUB_SWING;

  /**
   * The club strike preset: a club or a baton brought down from above, its
   * striking contact the tip. The `clubStrike` row of `WeaponMelee` reads it,
   * so the row and the preset share one value.
   */
  export const CLUB_STRIKE: IAutoMovieMotionHumanBlade.IClubPreset =
    HUMAN_BLADE_CLUB_STRIKE;

  /**
   * The reload preset: the support hand's palm pressed once at the place the
   * composition names (the pistol's `magazine` contact). The `reload` row of
   * `WeaponMelee` reads it, so the row and the preset share one value.
   */
  export const RELOAD: IAutoMovieMotionHumanBlade.IReloadPreset =
    HUMAN_BLADE_RELOAD;
}
