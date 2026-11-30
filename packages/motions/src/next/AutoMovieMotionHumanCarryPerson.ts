import { HumanCarriedLean as HumanCarriedLeanSource } from "../compose/internal/HumanCarriedLean";
import { HumanAssistedTransfer as HumanAssistedTransferSource } from "../lexicon/internal/HumanAssistedTransfer";
import { HumanCarried as HumanCarriedLaw } from "../lexicon/internal/HumanCarried";
import { HumanCarriedCoupling as HumanCarriedCouplingSource } from "../lexicon/internal/HumanCarriedCoupling";
import { HumanCoupled as HumanCoupledSource } from "../lexicon/internal/HumanCoupled";

/**
 * Carrying a person: the carry, its lift and its set-down. An infant held is
 * `IAutoMovieMotionHumanCare.holdInfant`.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `carryPerson`: Being carried by another person: on the back, in the arms or
 *   over a shoulder, lifted onto the bearer and set down again.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `CarriedCoupling`: The named carries as keys of a body borne on others: the
 *   borne regions each bearer hand grips, the nearer grips, the drags and the
 *   paired sides.
 * - `CarriedLean`: The carrier's lean against the load of a carried person: a
 *   load on the back brings the trunk forward, a load before the chest or
 *   pulled from ahead brings it back, so the carrier's and the load's common
 *   centre of mass stays over the feet.
 * - `Coupled`: The two-body compositions: carries with their lift and set-down, a
 *   supported walk, and throws and takedowns, each a mutual record over shipped
 *   laws, with no law per hold.
 * - `assistedTransfer`: Help a seated person move to another seat, rising,
 *   pivoting on the feet and sitting, while holding the helper's hand.
 *
 * Use `IAutoMovieMotionHumanCarried.IParams` for the carry and
 * `IAutoMovieMotionHumanCarriedLift.IParams` for the lift and set-down timing.
 */
export namespace AutoMovieMotionHumanCarryPerson {
  /**
   * Being carried by another person. `carried` is a rigid ride on one bone of
   * the carrier: the carried person keeps the posture they are in and goes with
   * that bone (the upper chest when none is named), so whatever the carrier
   * does takes them along.
   *
   * The named carries (`CARRIES`: piggyback, cradle, over the shoulder,
   * supported, the dance lifts, the shoulder ride and the drags) are two laws
   * for the two people, both on `AutoMovieMotionHumanBearing.couple`: `borne`
   * lifts the carried body onto its bearer, rests it there by every contact of
   * the carry with its load share, and sets it down on its feet; `bearing`,
   * performed over the carrier's own action or alone, lays the carrier's hands
   * on the carry's holds of the person named by `of`. Both roles take the same
   * parameters, so their lift, hold and set-down agree.
   */
  export import carryPerson = HumanCarriedLaw;

  /**
   * The named carries as keys of a body borne on others
   * (`AutoMovieMotionHumanBearing.couple`): the borne regions each bearer hand
   * grips (`HOLDS`), the nearer grips a short helper takes instead (`NEARER`),
   * the carries that rest the borne body on the floor (`DRAGS`), the carry a
   * second helper takes on the other side (`PAIRED`), and a carry's key built
   * from its row (`key`).
   */
  export import CarriedCoupling = HumanCarriedCouplingSource;
  /**
   * The carrier's lean against the load of a carried person: a load on the back
   * brings the trunk forward, a load before the chest or pulled from ahead
   * brings it back, so the carrier's and the load's common centre of mass stays
   * over the feet.
   *
   * The lean is an additive layer, as breath and affect are: the whole body
   * pitches about the midpoint of its planted feet by the angle, the inverted
   * pendulum whose moment balance the angle solves (`HumanLoad.lean`), on top
   * of whatever the carrier's own action holds, so a walk keeps its joints and
   * counter-rotation and its feet stay planted. A walk keeps its trunk for
   * itself, so the lean cannot be part of `bearing`, which is an overlay; the
   * composition schedules the layer over the carry: `layers: { carrier: [{
   * layer: HumanCarriedLean.layer("piggyback"), from: { of: "carry" }, to: {
   * of: "carry", event: "end" }, fade: HumanCarried.TAKE }] }`, with `carry`
   * the anchor of the carrier's action.
   *
   * The direction is the mechanics' and the load-carriage literature's: the
   * trunk's forward lean grows with a load carried on the back (Knapik, Harman
   * and Reynolds 1996, "Load carriage using packs", Applied Ergonomics 27, a
   * review). The sizes are provisional: no study of carrying a whole person was
   * read for them. A piggyback leans 20 degrees forward, a load over the
   * shoulder 10; a cradle and the drags lean back 10. The dance lifts have no
   * table angle: their lean is the coupled load's moment balance alone
   * (`AutoMovieMotionHumanBearing.couple`), and none without it.
   *
   * `bearing` performed as its own action tips the carrier by the coupled
   * pair's own balance through `tipped` (`AutoMovieMotionHumanBearing.couple`,
   * a lone bearer's stance), forward and sideways; performed over a walk, which
   * keeps its trunk, the composition schedules that tip as a layer (`coupled`);
   * the table's layer is left for a carry with no person.
   *
   * First pass: the layer's lean is a constant of the carry, coming in over the
   * window's fade; it does not follow the carrier's stride.
   */
  export import CarriedLean = HumanCarriedLeanSource;

  /**
   * The two-body compositions: carries with their lift and set-down, a
   * supported walk, and throws and takedowns, each a mutual record over shipped
   * laws, with no law per hold.
   *
   * - **carry**: the bearer performs `bearing` with the borne person named, the
   *   borne person `borne` on the bearer, so the pair is one coupled meeting: a
   *   fireman's carry (`overShoulder`), a piggyback, a cradle, a supported walk
   *   (`supported`), a drag, each with the lift into it and the set-down out of
   *   it as the borne body's support sequence.
   * - **throw**: the thrower takes a collar-and-sleeve grip and enters under the
   *   thrown body, its fulcrum lowered to the height of the thrown body's front
   *   (`clinch` with `under`, tsukuri), and the thrown person answers the pull
   *   through it (`perturb`) with the author's outcome, turning over the
   *   throw's fulcrum on the thrower when thrown. The pull itself is the
   *   performance's force input
   *   (`AutoMovieMotionHumanPerformance.IInput.forces`, sized by
   *   `AutoMovieMotionHumanForce.breaking` or `pull`), since a force starts no
   *   action.
   *
   * The fulcrum of each throw is the thrower's region the thrown body turns
   * over in the throw's common description: seoi-nage over the upper back and
   * shoulder, o-goshi over the hip at the lower back, o-soto-gari backward over
   * the reaping thigh, the single-leg takedown over the shoulder driven into
   * the hip.
   *
   * - **carry** also gives the dance's waist lift and overhead lift (`waistLift`,
   *   `overheadLift`: the lifted body coupled to the lifter, the overhead one
   *   held an arm's length above the shoulders).
   * - **supportWalk**: one person walked between two helpers, each with `bearing`
   *   on its side of a supported walk and the helped person `borne` on both,
   *   one coupled meeting of three roles.
   * - **helpUp**: helping someone up from the floor, both performing `support`,
   *   the helped hand gripping the helper's palm until the feet bear alone.
   * - **grappling**: both performers follow one authored grappling scene,
   *   including its lead side, result and clock.
   *
   * Arm wrestling is `AutoMovieMotionHumanTouch.Social.armWrestle` with the
   * author's winner; the loser's trunk turn the winner's torque gives is not
   * planned. A tug of war has no law.
   */
  export import Coupled = HumanCoupledSource;

  /**
   * Help a seated person move to another seat, a chair to a care seat or a
   * bed: the helped person rises, pivots on the feet and sits on the second
   * seat, holding the helper's hand, while the helper stands facing them and
   * holds the reached palm.
   *
   * Register the law and compose its `mutual` record with both performers
   * (`helper`, `helped`). Each phase lasts `seconds` (0.55 s when absent),
   * seven in all, marked by the events `sourceSupported`, `clasped`,
   * `standingTogether`, `leadingFoot`, `destinationFeet`,
   * `destinationSupported` and `released`; the hands hold from `clasped` to
   * `destinationSupported`. The helped person's supports change one at a
   * time, each new one bearing before the old one lets go
   * (`AutoMovieMotionHumanBase.hang`), and the act ends seated on the second
   * seat.
   *
   * Refusals: `seconds` not above 0; a seat the prop does not declare as a
   * bounded, level seat below 0.4 of the stature, or a station past its edge
   * (`from` or `to`); the same prop for both seats; a helped person not
   * already seated on the first seat.
   *
   * @example
   * ```ts
   * AutoMovieMotionHumanChain.mutual(
   *   AutoMovieMotionHumanCarryPerson.assistedTransfer.mutual,
   *   { helper: nurse, helped: patient },
   *   {
   *     from: { prop: "chair", point: "seat" },
   *     to: { prop: "bed", point: "seat" },
   *     clasp: { x: 0, y: 1, z: 0.35 },
   *   },
   * );
   * ```
   */
  export const assistedTransfer: typeof HumanAssistedTransferSource =
    HumanAssistedTransferSource;
}
