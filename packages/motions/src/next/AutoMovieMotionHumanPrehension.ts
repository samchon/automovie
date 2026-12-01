import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCarryHang,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPickUpMoving,
  IAutoMovieMotionHumanPutDownAperture,
} from "@automovie/interface";

import { carryHang as carryHangLaw } from "../handling/internal/carryHang";
import { pickUp as pickUpLaw } from "../handling/internal/pickUp";
import { pickUpMoving as pickUpMovingLaw } from "../handling/internal/pickUpMoving";
import { putDown as putDownLaw } from "../handling/internal/putDown";
import { putDownAperture as putDownApertureLaw } from "../handling/internal/putDownAperture";
import { regrasp as regraspLaw } from "../handling/internal/regrasp";

/**
 * Taking, holding and releasing an object by hand: the grasp, the carry pose
 * and the regrasp. pickUp and putDown share one reach model (`Model`).
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `pickUp`: Reaching for a prop's grip, grasping it and lifting it clear.
 * - `putDown`: Setting a held prop down at a place and letting go.
 * - `regrasp`: A held object moved within or with the hand that holds it, without
 *   being put down: turned about one of its own axes (a key in a lock, a cap),
 *   shifted to another of its grips (a pen turned into a writing grip, a phone
 *   from a carry grip to a texting grip), or rolled across the fingers (a
 *   coin).
 * - `carryHang`: Loads carried at the sides with the arms hanging, performed over
 *   a walk (`AutoMovieMotionHumanChain.over`): a farmer's walk.
 * - `pickUpMoving`: Intercept a mounted prop on a translating support at an
 *   authored time.
 * - `putDownAperture`: Register and stage an aligned solid-object insertion and
 *   seated handoff.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanPrehension} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanPrehension {
  /**
   * Reaching for a prop's grip, grasping it and lifting it clear.
   *
   * The goal is the grip, not the arm: the hand's grip socket is brought onto
   * the prop's grip affordance along its approach axis (`Grasp`), taken as the
   * archetype declares it: untilted, and from the side about the grip's axis
   * the arm reaches with the least wrist error among the sides its declared
   * symmetry allows (any side of a round grip, either of a half-symmetric one,
   * the declared one otherwise; `pickUpSearch.TURNS`); a use's grasp is
   * searched over its own turns and tilts. Then the fingers open to the peak
   * aperture on the way and close on the prop's colliders until contact
   * (`Grip`), and inverse kinematics solves the arm. Where the arm reaches the
   * grip from the posture the action is entered in, the rest of the body holds
   * that posture, so a pick up continues a stand or the deepest point of a bend
   * with its feet planted, and only the reaching arm and its fingers move.
   * Where it does not, a standing body is lowered toward the grip over the
   * reach, as the bend law lowers it (`pickUpPosture`): a slight lean at a
   * counter, a stoop or a squat for a low one, the feet planted; a seated one
   * leans from its seat; and where the arm still misses, the trunk turns toward
   * the grip first and a standing body then takes one adjustment step
   * (`pickUpAdjust`). The lift is the whole body's: the trunk or the stance
   * carries what the arm cannot, and where neither does, the step is taken for
   * the grip and the lifted place together (`pickUpStance`). A body that moved
   * for the grip or the lift straightens after it over as long as the reach,
   * the hand riding with the shoulder, and the event `upright` closes the
   * action.
   *
   * Phases:
   *
   * 1. Reach: the reach-to-grasp transport (`Model`): the two-factor movement time
   *    of McIntosh et al. (2018) for the wrist's travel and the grasped width,
   *    with the performer's timing variability; the hand comes in the last
   *    stretch along the approach axis from a setback equal to the peak
   *    aperture, so the open hand clears the object, and the aperture peaks
   *    inside Jeannerod's 60 to 70 % band.
   * 2. Load: the hand holds for 0.15 s with the fingers closed, the preload and
   *    load phases that precede lift-off in a precision lift (Johansson and
   *    Westling 1984, Exp. Brain Res. 56:550); the duration is provisional, as
   *    the phase durations themselves were not reached.
   * 3. Lift: the wrist rises `lift` metres (0.1 m when absent, provisional: about
   *    a hand's breadth clear of the support, or 0 when the other hand already
   *    holds it) on a minimum-jerk profile timed by the same movement-time law.
   *    Where the arm alone cannot bring the wrist to its lifted place, the
   *    trunk inclines toward it, or a lowered body straightens part of the way,
   *    over the lift (`pickUpLift.raise`); a lift the planned hand still falls
   *    short of by more than the arm solver's place tolerance is refused on
   *    `lift` (`pickUpLift.judged`).
   *
   * The hand grips the prop from `gripClosed` to the end, which attaches the
   * prop to the hand (`AutoMovieMotionHumanPerformance.prop`), so the prop
   * rides the lift, and the plan declares a hold from `gripClosed`, so the hand
   * keeps the prop with its closed fingers through later actions (carried with
   * the trunk while a walk or a turn drives the body) until a put down or a
   * hand over takes it. A second hand steadies a prop the other already
   * carries; it takes the grip without a lift, and an independently requested
   * lift is refused on `lift`.
   *
   * Events: `gripClosed`, `liftOff`, `lifted`, and `upright` after a body
   * lowered for the grip or inclined for the lift straightens. A pick up cut
   * into a stand before `gripClosed` abandons the reach; after `lifted` it
   * continues into a stand, a walk, a put down or a hand over. A grip no
   * lowering brings within the arm, or one beyond the arm of a body that is not
   * standing, is refused with the step named.
   */
  export const pickUp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPickUp.IParams> =
    pickUpLaw;

  /**
   * Setting a held prop down at a place and letting go.
   *
   * The goal is the prop's resting frame, not the hand: the author names where
   * the prop's origin goes (and optionally its heading), and the hand is placed
   * wherever holds the prop there, by the rigid hand-to-prop offset the grip
   * has kept since it closed (the prop's displayed frame and the hand's at the
   * start, so whatever the grasp was, the same grasp lays the prop down). With
   * `on`, the prop is put on a bone of the performer's own body instead, at its
   * frame on that bone as the body stands at the start, and is worn there from
   * `placed` (`IHumanActionPlan.wears`). With `onto`, it is set on another
   * prop's socket, its own socket laid on it, and rides that socket from
   * `placed` as the other prop's articulations pose it
   * (`IHumanActionPlan.mounts`): an arrow nocked on a bow's string, drawn back
   * with it. A free placement uses the prop's declared rest rotation turned to
   * the requested heading, or the whole `rotation` the author declares, such as
   * a card laid face up. The arm keeps its entry configuration as its reference
   * while the rest of the body keeps its entry posture.
   *
   * Phases: a transport of the hand to the placing frame, timed by the
   * reach-to-grasp movement time over the travel (`Model`), its last 0.05 m
   * straight down so the prop lands rather than slides (provisional setback);
   * the release, the fingers opening flat over 0.2 s (provisional) as the grip
   * ends, which leaves the prop where it was placed; and the hand's return to
   * where the arm hangs, rising the same 0.05 m first, over another movement
   * time.
   *
   * Events: `placed` transfers the prop from the grip to its resting frame.
   * `release` marks the end of finger opening. A placing frame beyond the arm's
   * reach is refused, as is a placement without a destination. A rigid receiver
   * with an authored motion track may translate horizontally at constant speed
   * during a direct placement. The hand arrives with the receiver's velocity,
   * opens while tracking it, and eases away afterward.
   */
  export import putDown = putDownLaw;

  /**
   * A held object moved within or with the hand that holds it, without being
   * put down: turned about one of its own axes (a key in a lock, a cap),
   * shifted to another of its grips (a pen turned into a writing grip, a phone
   * from a carry grip to a texting grip), or rolled across the fingers (a
   * coin). Rows name each kind (`Regrasp`).
   *
   * `twist`: the wrist does the turn and the grip holds. The hand, and the
   * object riding it with the offset stored at closure, rotate together about
   * the object's axis line, an affordance whose translation lies on the axis
   * and whose `+X` is its direction, so the object turns about its own axis
   * only; the angle is counter-clockwise looking down the axis.
   *
   * `regrip`: the object moves in the still hand from the grip it is held by to
   * the grip a named affordance takes (`Grasp.hand`, the grip a pick-up of that
   * affordance would close), as the grip window's in-hand motion
   * (`HumanContactWindow.inHand`): its origin on a straight line in the hand
   * and its rotation along the shortest arc, both on one minimum-jerk profile.
   *
   * `roll`: the object rolls without slipping from the forefinger's pad to the
   * little finger's across the relaxed hand, turning about the palm's normal by
   * the distance over its radius (the affordance `axis`'s `radius`).
   *
   * The fingers hold their shape through the move. `done` marks the end, and
   * the grip and its new offset follow the hand into the next action.
   * Minimum-jerk timing (Flash and Hogan 1985) gives a provisional 0.6 s to a
   * grip change or roll, and 0.6 s per 90 degrees to a twist. Skill and seed
   * leave these moves and times unchanged.
   *
   * Take the prop in `hand` first to avoid `base` on `hand`. Give a nonzero
   * `angle` and an `axis` affordance for a twist, a `to` affordance for a grip
   * change, or an `axis` with a `radius` for a roll. The forearm admits up to
   * 160 degrees in either direction. Use several smaller twists for a longer
   * turn, with grip changes while another support holds the prop.
   */
  export import regrasp = regraspLaw;

  /**
   * Loads carried at the sides with the arms hanging, performed over a walk
   * (`AutoMovieMotionHumanChain.over`): a farmer's walk. Each hand that holds a
   * prop is let down until its arm hangs nearly straight from the shoulder, a
   * little out from the thigh, the hand turned as it held the prop (carried
   * round with the body when the walk turns), and holds it there.
   *
   * Each wrist goes `HANG` of the arm (upper arm and forearm) below its
   * shoulder, read on the walk's posture each second, and `OUT` of the half
   * shoulder width out to the side; the arms leave their carrying pose over
   * `SETTLE` seconds and keep the walk's posture otherwise. The props stay in
   * the hands: the law grips them through its whole length and leaves them held
   * after.
   */
  export const carryHang: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarryHang.IParams> =
    carryHangLaw;

  /**
   * Intercept a mounted prop on a translating support at an authored time. The
   * hand matches incoming velocity at closure, brakes over the load phase, and
   * lifts with the ordinary pickup's stance, grip and cancellation rules.
   * Register this law in the performance's `laws` and the typed authoring
   * chain.
   */
  export const pickUpMoving: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPickUpMoving> =
    pickUpMovingLaw;

  /**
   * Register and stage an aligned solid-object insertion and seated handoff.
   *
   * Use with AutoMovieMotionHumanChain.extend({ putDownAperture }) and supply
   * the law to AutoMovieMotionHumanPerformance. The receptacle must hold its
   * opening and seat fixed until the empty hand has withdrawn through the
   * opening. The authored corridor must clear the prop and hand.
   *
   * Adult shape-sorter trials distinguish transport to the opening from
   * insertion, with orientation primarily adjusted during transport (Ossmy et
   * al. 2020, Figures 1 and 3,
   * https://pmc.ncbi.nlm.nih.gov/articles/PMC6851484/).
   *
   * A receptacle with a guide (`onto.guide`) carries the object itself from the
   * opening to the seat: the object rides the guide's socket while the
   * placement drives the guide's slider back to the seat, as a scabbard guides
   * its blade home, and the hand follows on its grip.
   */
  export const putDownAperture: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPutDownAperture> =
    putDownApertureLaw;
}
