import { HumanAssistedTransfer as HumanAssistedTransferSource } from "../lexicon/internal/HumanAssistedTransfer";
import type { IAutoMovieMotionHumanAssistedTransfer } from "@automovie/interface";
import { HumanCoupled as HumanCoupledSource } from "../lexicon/internal/HumanCoupled";

/**
 * Carrying a person: the carry, its lift and its set-down. An infant held is
 * `IAutoMovieMotionHumanCare.holdInfant`.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `assistedTransfer`: Help a seated person move to another seat, rising,
 *   pivoting on the feet and sitting, while holding the helper's hand.
 *
 * Use `IAutoMovieMotionHumanCarried.IParams` for the carry and
 * `IAutoMovieMotionHumanCarriedLift.IParams` for the lift and set-down timing.
 */
export namespace AutoMovieMotionHumanCarryPerson {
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
  export const assistedTransfer: IAutoMovieMotionHumanAssistedTransfer.ILaw =
    HumanAssistedTransferSource;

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
}
