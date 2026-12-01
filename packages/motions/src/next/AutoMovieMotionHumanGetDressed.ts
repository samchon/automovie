import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBindPartner,
  IAutoMovieMotionHumanCoatPartner,
  IAutoMovieMotionHumanDressPartner,
  IAutoMovieMotionHumanGetDressed,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { bindPartner as bindPartnerLaw } from "../dressing/internal/bindPartner";
import { coatPartner as coatPartnerLaw } from "../dressing/internal/coatPartner";
import { composeHumanAdjustCuff as composeHumanAdjustCuffLaw } from "../dressing/internal/composeHumanAdjustCuff";
import { composeHumanStraightenPartnerTie as composeHumanStraightenPartnerTieLaw } from "../dressing/internal/composeHumanStraightenPartnerTie";
import { dressPartner as dressPartnerLaw } from "../dressing/internal/dressPartner";
import { placeOverHead as placeOverHeadLaw } from "../dressing/internal/placeOverHead";
import { presentHand as presentHandLaw } from "../dressing/internal/presentHand";
import { slipRing as slipRingLaw } from "../dressing/internal/slipRing";
import type { AutoMovieMotionHumanChainCore } from "../chain/AutoMovieMotionHumanChainCore";

/**
 * Dressing another person, or being dressed by one: binding, coating, ring and
 * garment handovers between a dresser and a partner, and the staged
 * straightening of a tie or a cuff. The laws are planned by the chain between
 * the two bodies; the two helpers append shipped touch actions to the
 * performer's chain, so they are fitted, refused and checked as those actions
 * are.
 *
 * The helpers djustCuff and straightenPartnerTie take the chain first and
 * return it with the actions appended, as the runtime namespace takes it; the
 * laws take their parameters and an anchor.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `bindPartner`: Bind another performer with a held restraint.
 * - `dressPartner`: Dress another performer.
 * - `coatPartner`: Help a partner into a coat.
 * - `slipRing`: Slip a ring onto a partner's finger.
 * - `presentHand`: Present a hand to a partner.
 * - `placeOverHead`: Set a neck loop over a partner's head.
 * - `straightenPartnerTie`: Stage straightening a partner's tie, facing them: the
 *   flat palm of one hand smooths the tie's front blade along the partner's
 *   sternum with one short sweep, as `composeHumanStraightenTie` does on one's
 *   own with the fingertips; on another's chest the palm lays the blade flat.
 * - `adjustCuff`: Stage a cuff adjustment by presenting the sleeved wrist across
 *   the waist and bringing the opposite hand's curled fingertips to the cuff
 *   for a brief hold.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanGetDressed} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanGetDressed {
  /**
   * Bind another performer with a held restraint. The binder's hand carries the
   * restraint to the partner's region by the arm phrase that visits a target,
   * the fingers down and the palm turned in (the thumb ahead, clear of the
   * binder's own hips), and the restraint is worn on the bone under the region
   * from the phrase's stroke with the link: the partner's other region's bone,
   * or a scene target, and the slack. The performance then keeps the bound
   * parts where they were when the restraint went on (`HumanPerformanceBonds`)
   * until a later grip takes it off.
   */
  export const bindPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBindPartner> =
    bindPartnerLaw;

  /**
   * Dress another performer. The dresser's hand carries the held item to the
   * partner's region by the arm phrase that visits a target, the item is worn
   * on the partner's bone under that region from the phrase's stroke, when the
   * hand arrives, and the hand's grip ends there and no hold is left on the
   * item, so custody passes from the hand to the partner's body without a gap
   * or an overlap. The partner's region is read where it is at the phrase's
   * start, so a partner who presents a hand, bows or kneels first is met where
   * they stand. A region beyond the standing arm, such as a kneeling partner's
   * crown, is reached by the least hinge at the hips that brings the wrist
   * within the arm (`HumanTrunkPose`), so the dresser keeps its standoff; no
   * hinge within the hip's range is refused as a reach.
   */
  export const dressPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDressPartner> =
    dressPartnerLaw;

  /**
   * Hold a jacket open for another performer and leave it worn on their chest.
   *
   * Stage the dresser behind the partner with the jacket already in hand. Give
   * `prop` a `wear` socket and both sleeve openings. Set `hold` to the positive
   * seconds needed for the partner's `wardrobe` actions with `kind: "sleeveIn"`
   * and `held: true`. When both hands hold the jacket and `hand` is absent, the
   * right hand carries it.
   *
   * `collarReady` marks arrival at the collar. `jacketWorn` ends the grip and
   * starts chest attachment after the authored hold and a 0.28 s settle.
   * `relax` marks the hand's return. Skill and seed affect transport timing and
   * approach. They leave the collar and the partner's threading window fixed.
   * The approach and return keep the arm clear of the partner.
   *
   * A `parameter` refusal on `hold` requires a positive duration. For a
   * `participant` refusal on `partner`, name another performer. For a missing
   * socket (`affordance` on `opening`), add the garment's `wear` socket. For a
   * hold or reach refusal, use the occupied hand and place the dresser where
   * that hand can reach around the partner.
   *
   * @example
   *   dresser.act("coatPartner", {
   *     prop: "jacket",
   *     partner: "wearer",
   *     hand: "right",
   *     hold: 2,
   *   });
   */
  export const coatPartner: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCoatPartner> =
    coatPartnerLaw;

  /**
   * Put a held ring on a partner's finger while supporting their forearm.
   *
   * Stage the partner with `presentHand`. The ring's `wear` socket defines its
   * hole along local +Y. Specify the partner, ring, and optionally the
   * partner's hand, finger and dresser's carrying side. The defaults are the
   * partner's left ring finger and the dresser's right hand.
   *
   * The free palm goes below the partner's forearm and stays as the other hand
   * slides the ring. The ring's hole lines up along the chord from the phalanx
   * seat to the fingertip. At `strokeEnd`, the ring becomes worn on the
   * proximal phalanx and its grip ends. The two arms then return. Skill and
   * seed affect the transport phases and the approach. They preserve the seat,
   * ring axis and order of contact.
   *
   * A `participant` refusal on `partner` or `finger` requires a different
   * performer or a finger present on their rig. For an `affordance` refusal on
   * `prop`, stage the ring in the carrying hand. For a `reach` refusal, leave
   * space between the dresser and the partner's forearm.
   */
  export const slipRing: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSlipRing> =
    slipRingLaw;

  /**
   * Offer a hand palm-down for a partner to reach.
   *
   * Pick the hand with `side` (left if absent) and specify a positive `hold` in
   * seconds. The upper arm hangs and the forearm extends in front of the
   * performer. The hand takes an inward position set by the body's proportions.
   * `ready` begins the hold and `relax` begins the return. Skill and seed
   * affect the free transport. The hold keeps its exact authored seconds. A
   * `parameter` refusal on `hold` requires a positive duration.
   */
  export const presentHand: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPresentHand> =
    presentHandLaw;

  /**
   * Set a neck loop over a partner's head. The loop's path is
   * `placeOverHeadPath`'s, read on the partner's displayed body at the action's
   * start, so a partner who bows, kneels or sits first is met where they are.
   * The hand that holds the loop at entry first presents it level before the
   * chest (its nearest edge `PRESENT` off the chest, `BELOW` the shoulders),
   * turned as it will go over the head, and the other hand closes on the loop's
   * other handle there by `ready`, without carrying it. Both hands carry it
   * along the path over the stroke; at `strokeEnd` it is worn on the partner's
   * upper chest (the sternum region's bone) and both grips end, and the hands
   * return. Both arms are laid in one trajectory (`trajectoryArmGoal` with `with`).
   * Before any of it, the loop's inner half-breadth is checked against the
   * partner's head radius, and the hands' highest places, above the crown,
   * against the arm's reach from each shoulder: a loop too narrow for the head,
   * or a crown the arms cannot clear (a standing tall partner), is refused with
   * the measure, so the partner bows or kneels. Down past the crown to a seated
   * partner's nape and chest the dresser hinges at the hips by the least angle
   * that keeps both wrists within their arms along the path (`HumanTrunkPose`),
   * as `dressPartner` reaches a kneeling crown.
   */
  export const placeOverHead: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlaceOverHead> =
    placeOverHeadLaw;

  /**
   * Stage straightening a partner's tie, facing them: the flat palm of one hand
   * smooths the tie's front blade along the partner's sternum with one short
   * sweep, as `composeHumanStraightenTie` does on one's own with the
   * fingertips; on another's chest the palm lays the blade flat. The partner's
   * sternum is the garment's landmark, read where the partner stands when the
   * touch starts, so the partner is placed first.
   *
   * @param chain The dresser's entry chain.
   * @param params The partner whose tie is straightened and the smoothing side.
   * @param anchor A stable cue id for the smoothing action.
   * @returns The same kind of chain with one touch appended.
   */
  export const straightenPartnerTie: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    params: IAutoMovieMotionHumanGetDressed.IStraightenPartnerTie,
    anchor?: string,
  ) => Chain = composeHumanStraightenPartnerTieLaw;

  /**
   * Stage a cuff adjustment by presenting the sleeved wrist across the waist
   * and bringing the opposite hand's curled fingertips to the cuff for a brief
   * hold. The wrist serves as the garment landmark.
   *
   * @param chain The performer's entry chain.
   * @param params The `cuff` side of the sleeve being adjusted.
   * @param anchor A stable cue id for the adjustment.
   * @returns The same kind of chain with one touch appended.
   */
  export const adjustCuff: <Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    params: IAutoMovieMotionHumanGetDressed.IAdjustCuff,
    anchor?: string,
  ) => Chain = composeHumanAdjustCuffLaw;
}
