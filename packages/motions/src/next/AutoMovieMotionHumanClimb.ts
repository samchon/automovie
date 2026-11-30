import { climbLadder as climbLadderLaw } from "../climbing/internal/climbLadder";
import { wallClimbSupport as wallClimbSupportLaw } from "../climbing/internal/wallClimbSupport";
import { HumanRope as HumanRopeLaw } from "../lexicon/internal/HumanRope";
import { HumanTreeClimb as HumanTreeClimbLaw } from "../lexicon/internal/HumanTreeClimb";
import { climbStairs as climbStairsLaw } from "../terrain/internal/climbStairs";

/**
 * Climbing with the support law: the ladder, the stairs, the rope, the tree and
 * a wall on fixed holds. One limb at a time takes the body's weight; a beat is
 * 0.8 s on a ladder and 0.6 s on a rope or tree (provisional).
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `climbLadder`: Climbing a vertical fixed ladder from the floor before it, in
 *   the four-beat ipsilateral pattern: right hand, right foot, left hand, left
 *   foot, one limb moving at a time, so three limbs always hold the ladder
 *   (Jensen and Holland 2020, Int J Environ Res Public Health 17:2897).
 * - `climbStairs`: Climbing a flight of stairs up or down from standing before
 *   its first nosing, step over step (one foot per tread) or step by step (both
 *   feet on each tread), ending with both feet on the last tread.
 * - `rope`: Crossings on an anchored rope: a hand-over-hand climb with a foot
 *   lock, a rappel or fast-rope descent, a hanging or monkey-crawl traverse and
 *   a swing to a named landing (`planRope`).
 * - `treeClimb`: Climbing a tree by its lower branches, sitting astride one and
 *   climbing down or dropping from the lowest (`planTreeClimb`).
 * - `wallClimbSupport`: Build the stances for `AutoMovieMotionHumanChain.support`
 *   from a route on fixed wall holds.
 *
 * Use the matching input from `@automovie/interface`:
 * `IAutoMovieMotionHumanClimbLadder.IParams`,
 * `IAutoMovieMotionHumanClimbStairs.IParams`,
 * `IAutoMovieMotionHumanRope.IParams`,
 * `IAutoMovieMotionHumanTreeClimb.IParams`, or
 * `IAutoMovieMotionHumanWallClimb`.
 */
export namespace AutoMovieMotionHumanClimb {
  /**
   * Climbing a vertical fixed ladder from the floor before it, in the four-beat
   * ipsilateral pattern: right hand, right foot, left hand, left foot, one limb
   * moving at a time, so three limbs always hold the ladder (Jensen and Holland
   * 2020, Int J Environ Res Public Health 17:2897).
   *
   * The goals are rungs: the ladder is a prop of the scene, a fixture
   * (`IHumanProp.fixed`) that the hands grip and never carry, and its rungs are
   * its own `rung1` upward (`createLadder`'s affordances), read where the
   * ladder stands at the action's start. The rungs' spacing must lie in OSHA
   * 1910.23(b)(2)'s 25 to 36 cm and their line be upright; the climber stands
   * before the ladder, facing it within `FACING` degrees, the toes within
   * `NEAR` of the rungs and between the rails. A ladder that is no fixture,
   * leans, has too few rungs above the hands, or one the climber stands away
   * from, is refused. Each foot stands with its ball on a rung's top, and each
   * hand grips a rung (Jensen and Holland found rungs used in 59 of 80 tasks)
   * at the rung nearest half an upper arm below the shoulder's height above the
   * feet (`GRIP_DROP`, provisional). Each foot's rungs take the settled
   * stance's heading, while the feet leave the floor from where the entry put
   * them. First both hands reach their rungs, then every beat moves one limb up
   * one rung: a foot on a minimum-jerk arc that clears the rung below by
   * `CLEARANCE`, a hand on a minimum-jerk path. The pelvis stays `BACK` leg
   * lengths behind the rungs and rises with the feet, lowered wherever a
   * planted leg could not reach. Each beat takes `BEAT` seconds (provisional),
   * scaled by the manner's tempo. Events: `handsOn`, then per beat
   * `<limb>Release<n>` and `<limb>Contact<n>`, the limb one of `rightHand`,
   * `rightFoot`, `leftHand`, `leftFoot`.
   *
   * A named `landing` hands the whole floor-to-landing route, up or down, to
   * `planLadderAccess`, which stages it over the shared support law.
   *
   * Not yet: the two-beat patterns, and hanging, traversing, mantling and
   * vaulting (not yet staged).
   */
  export import climbLadder = climbLadderLaw;

  /**
   * Climbing a flight of stairs up or down from standing before its first
   * nosing, step over step (one foot per tread) or step by step (both feet on
   * each tread), ending with both feet on the last tread.
   *
   * The steps are `AutoMovieMotionHumanStep.climb`'s: each foot on the middle
   * of its tread, each swing clearing every nosing, the pelvis as high as both
   * legs reach, the trunk inclined forward going up and by a walk's inclination
   * going down, at 90 steps a minute scaled by the square root of the hip
   * height (Mian, Narici, Minetti and Baltzopoulos 2007, Gait Posture 26:463;
   * Alexander 1984), timed by `AutoMovieMotionHumanStep.climbing` and varied by
   * the manner's tempo. The clearance, the edge margin, the swing's share of a
   * step, the ascent lean, the settle and the first nosing's distance are the
   * `stairs.clearance`, `stairs.edge`, `stairs.swingShare`, `stairs.lean`,
   * `stairs.settle` and `stairs.start` defaults. Events: `toeOff<n>` and
   * `treadContact<n>` per step, numbered from 1, and `arrived` when the last
   * foot lands. A foot on a tread bears on the prop `on` names, or on the fixed
   * floor frame when no prop is named. An optional handrail names the gripping
   * hand and a bar on the fixed stair prop; the grip bears along that axis,
   * then releases before the final stance. A following walk can turn on the
   * landing.
   */
  export const climbStairs: typeof climbStairsLaw = climbStairsLaw;

  /**
   * Registers `rope.rope` to climb, descend, traverse, or swing on a fixed
   * rope's named `bar` affordance. Use `IAutoMovieMotionHumanRope.IParams` from
   * `@automovie/interface` to select the motion.
   *
   * Climbing and traversing use `rope.beat` seconds per move, scaled by the
   * performer's manner while keeping the holds on the rope. Traversing measures
   * `along` in metres along the bar. A monkey crawl reports `turn` before the
   * two foot hooks. A swing uses the pendulum and flight clock, which holds
   * `release` and `touchdown` fixed at every skill and seed.
   *
   * The rope must reach the declared climb or track. Correct `rise` or `along`,
   * or stage a longer fixed `line` affordance, if those parameters are refused.
   * A swing whose tangent flight cannot reach the named landing is refused on
   * `landing`. Move its fixed surface within reach.
   */
  export import rope = HumanRopeLaw;

  /**
   * Climbing a tree by its lower branches, sitting astride one and climbing
   * down or dropping from the lowest (`planTreeClimb`). Register
   * `HumanTreeClimb.climbTree` to use it.
   */
  export import treeClimb = HumanTreeClimbLaw;

  /**
   * Build the stances for `AutoMovieMotionHumanChain.support` from a route on
   * fixed wall holds. Each stance owns at least three distinct holds. Releasing
   * one foot before the other takes its hold stages a swap without sharing a
   * contact point. Hand targets locate the grip socket and foot targets locate
   * the toes. Quaine and Martin measured the change from four contacts to three
   * in _A biomechanical study of equilibrium in sport rock climbing_ (1999, DOI
   * 10.1016/S0966-6362(99)00024-7). The support planner owns contact placement,
   * timing and reach refusals. Finger closure and wall contact forces are
   * outside the point fit.
   *
   * @param route The starting holds and the ordered one-limb changes.
   * @returns The support parameters for the route.
   * @throws {AutoMovieMotionHumanRefusal} If two limbs claim one hold or an
   *   explicit release would leave fewer than three assignments.
   */
  export const wallClimbSupport: typeof wallClimbSupportLaw =
    wallClimbSupportLaw;
}
