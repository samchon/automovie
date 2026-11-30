import { AutoMovieMotionHumanStanceLaws } from "./internal/AutoMovieMotionHumanStanceLaws";
import { AutoMovieMotionHumanStanceRows } from "./internal/AutoMovieMotionHumanStanceRows";

/**
 * The standing postures: quiet standing, shifting weight, bending, crouching,
 * bracing, resting and curtsying.
 *
 * A planted posture computes no balance. A named rest or hold that fixes
 * parameter values is a preset, data spread into the law's parameters beside
 * the hold: `AutoMovieMotionHumanStance.ARMS_CROSSED`, `HANDS_ON_HIPS`,
 * `HANDS_IN_POCKETS`, `PARADE_REST`, `HANDS_CLASPED`, `HANDS_BEHIND_HEAD` and
 * `THINKING`, `REST_SIDE`, `CHIN_REST` and `ELBOW_SUPPORT` (`IRestPreset`),
 * `SQUAT_SIT` and `TAKE_COVER` (`ICrouchPreset`) and `MOUNTAIN_POSE`
 * (`IStandPreset`); a preset adds no method.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `stand`: Quiet standing: both feet planted where they are (or under the hips
 *   when entered from the air), the pelvis settling over them, the column
 *   upright on the plumb line and inclined slightly forward at the ankles
 *   ({@link standUpright}), arms hanging relaxed, and the body swaying
 *   slightly.
 * - `shift`: Shifting along a bench while seated: the seat socket slides sideways
 *   along the seat by the requested distance, while the feet stay planted and
 *   the hands stay on the thighs.
 * - `bend`: Bending down to bring a hand to a low point (the floor, a low shelf,
 *   a note on the ground) with the feet planted, by a stoop, a squat or a
 *   semi-squat, then straightening up.
 * - `crouch`: A crouch or a squat held in place: the hips sink over the planted
 *   feet to a knee flexion the depth names, the trunk inclines over the feet,
 *   the hands come to rest on the thighs above the knees, the body holds, then
 *   stands again.
 * - `brace`: Bracing for an expected impact, push or a falling body: the stance
 *   widens and staggers along the line of the coming force, the body lowers and
 *   leans into it, and the hands come up in front, all set before the force
 *   arrives.
 * - `rest`: Standing with the hands at rest places: in the front pockets, on the
 *   hips, arms crossed, clasped in front or behind, behind the head, or the
 *   chin on a fist, each hand moved there and held.
 * - `curtsy`: A small ceremonial curtsy.
 * - `standUpright`: The upright alignment of a body's quiet stance, solved from
 *   the body's own joints by forward kinematics, once per body.
 * - `shiftStandingWeight`: An intentional lateral pelvis shift with both feet
 *   planted on the ground.
 * - `braceOnThigh`: A palm carried from the angles the arm held onto its own
 *   thigh just above the knee (Frame's `aboveKnee` place), the hand support of
 *   a low posture, read on the legs the action has placed.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `ARMS_CROSSED`: The armsCrossed preset of `rest`: Arms crossed on the chest:
 *   each hand on the front of the other upper arm.
 * - `HANDS_ON_HIPS`: The handsOnHips preset of `rest`: Hands on the hips: each
 *   palm on the side of its own pelvis, the elbows out.
 * - `HANDS_IN_POCKETS`: The handsInPockets preset of `rest`: Hands in the
 *   pockets: each palm on the front pocket region of its own thigh.
 * - `PARADE_REST`: The paradeRest preset of `rest`: Parade rest: the hands
 *   clasped behind the back, on the sacrum.
 * - `HANDS_CLASPED`: The handsClasped preset of `rest`: The hands clasped in
 *   front of the pelvis.
 * - `HANDS_BEHIND_HEAD`: The handsBehindHead preset of `rest`: The hands behind
 *   the head, the elbows wide.
 * - `THINKING`: The thinking preset of `rest`: The thinker: the left hand
 *   supporting the other elbow, the right fist under the chin.
 * - `MOUNTAIN_POSE`: The mountain pose preset of `stand`: standing still for ten
 *   seconds, the yoga pose held.
 * - `SQUAT_SIT`: The squatSit preset of `crouch`: Squatting fully, the heels up,
 *   and holding three seconds (provisional).
 * - `TAKE_COVER`: The takeCover preset of `crouch`: Crouching and holding two
 *   seconds (provisional).
 * - `REST_SIDE`: The restSide preset of `rest`: Both hands at the sides: the arms
 *   hang.
 * - `CHIN_REST`: The restChinRest preset of `rest`: Both hands at the chin rest.
 * - `ELBOW_SUPPORT`: The restElbowSupport preset of `rest`: Both hands at the
 *   elbow support.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `Habit`: Habits: the small things people do with their hands, each a row of a
 *   shipped action.
 * - `Lexicon`: Named ways of standing and what a body does by itself, each a row
 *   of `rest` or `selfAction`.
 * - `Pose`: Whole-body postures and reactions under film names, each a row of a
 *   shipped action.
 * - `RestRows`: The rest places as rows: both hands of `rest` at one place under
 *   a name of its own, the time held left open; a production gives the two
 *   hands different places through `rest` itself.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanStance} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanStance {
  /**
   * Quiet standing: both feet planted where they are, the pelvis settling over
   * them, the body upright and inclined slightly forward at the ankles, the
   * arms hanging and a slight postural sway. It is the law behind the chain's
   * `stand`.
   *
   * `hold` is a positive duration in seconds, defaulting to `stand.SECONDS`
   * (1.5 s). Both feet keep their entry plants and the pelvis settles in at
   * most 0.5 s. `sway` sets a nonnegative RMS in metres, or zero to stand
   * still. Omit it for a skill-dependent amplitude of 3 to 4.8 mm. The seed
   * changes the sway path. Set `on.prop` to move with a supporting prop.
   *
   * The `settled` event marks the end of the pelvis settle. Any action can cut
   * the stand. A `base` refusal on `base` means the entry needs a rise to
   * standing or a landing closer to the floor.
   */
  export import stand = AutoMovieMotionHumanStanceLaws.stand;

  /**
   * Shifting along a bench while seated: the seat slides sideways along the
   * bench by the requested distance while the feet stay planted and the hands
   * stay on the thighs. It is the law behind the chain's `shift`. The seat
   * bears the body throughout, as when a seated person edges along.
   */
  export import shift = AutoMovieMotionHumanStanceLaws.shift;

  /**
   * Bending down to bring a hand to a low point (the floor, a low shelf, a note
   * on the ground) with the feet planted, by a stoop, a squat or a semi-squat,
   * then straightening up. It is the law behind the chain's `bend`.
   *
   * The palm ends on the target, facing it from above. The strategy sets the
   * knee flexion: a stoop keeps the knees nearly straight, a semi-squat bends
   * them 90 degrees and a squat 135.
   */
  export import bend = AutoMovieMotionHumanStanceLaws.bend;

  /**
   * A crouch or a squat held in place: the hips sink over the planted feet, the
   * trunk inclines, the hands rest on the thighs above the knees, the body
   * holds, then stands again. It is the law behind the chain's `crouch`.
   *
   * The depth is a knee flexion, so one depth fits every body: `partial` is
   * about 100 degrees and `full` 150 degrees.
   */
  export import crouch = AutoMovieMotionHumanStanceLaws.crouch;

  /**
   * Bracing for an expected impact, push or falling body: the stance widens and
   * staggers along the line of the coming force, the body lowers and leans into
   * it, and the hands come up in front, all set before the force arrives. It is
   * the law behind the chain's `brace`.
   */
  export import brace = AutoMovieMotionHumanStanceLaws.brace;

  /**
   * Standing with the hands at rest places: in the front pockets, on the hips,
   * arms crossed, clasped in front or behind, behind the head, or the chin on a
   * fist. It is the law behind the chain's `rest`.
   *
   * Each hand is laid on the body's own surface, so it touches the region
   * instead of sinking into it.
   */
  export import rest = AutoMovieMotionHumanStanceLaws.rest;

  /**
   * A small ceremonial curtsy: the right foot steps behind the left heel and
   * the knees bend slightly in a flat-footed dip, as a traditional greeting.
   */
  export import curtsy = AutoMovieMotionHumanStanceLaws.curtsy;

  /**
   * The `armsCrossed` preset for `rest`: arms crossed on the chest, each hand
   * on the front of the other upper arm. Spread it into the chain's `rest`
   * parameters beside the `hold`.
   */
  export import ARMS_CROSSED = AutoMovieMotionHumanStanceRows.ARMS_CROSSED;

  /**
   * The `handsOnHips` preset for `rest`: each palm on the side of its own
   * pelvis, the elbows out. Spread it into the chain's `rest` parameters beside
   * the `hold`.
   */
  export import HANDS_ON_HIPS = AutoMovieMotionHumanStanceRows.HANDS_ON_HIPS;

  /**
   * The `handsInPockets` preset for `rest`: each palm on the front pocket
   * region of its own thigh. Spread it into the chain's `rest` parameters
   * beside the `hold`.
   */
  export import HANDS_IN_POCKETS = AutoMovieMotionHumanStanceRows.HANDS_IN_POCKETS;

  /**
   * The `paradeRest` preset for `rest`: parade rest, the hands clasped behind
   * the back on the sacrum. Spread it into the chain's `rest` parameters beside
   * the `hold`.
   */
  export import PARADE_REST = AutoMovieMotionHumanStanceRows.PARADE_REST;

  /**
   * The `handsClasped` preset for `rest`: the hands clasped in front of the
   * pelvis. Spread it into the chain's `rest` parameters beside the `hold`.
   */
  export import HANDS_CLASPED = AutoMovieMotionHumanStanceRows.HANDS_CLASPED;

  /**
   * The `handsBehindHead` preset for `rest`: the hands behind the head, the
   * elbows wide. Spread it into the chain's `rest` parameters beside the
   * `hold`.
   */
  export import HANDS_BEHIND_HEAD = AutoMovieMotionHumanStanceRows.HANDS_BEHIND_HEAD;

  /**
   * The `thinking` preset for `rest`: the thinker, the left hand supporting the
   * other elbow and the right fist under the chin. Spread it into the chain's
   * `rest` parameters beside the `hold`.
   */
  export import THINKING = AutoMovieMotionHumanStanceRows.THINKING;

  /**
   * The mountain pose preset for `stand`: standing still for ten seconds, the
   * yoga pose held. Spread it into the chain's `stand` parameters.
   */
  export import MOUNTAIN_POSE = AutoMovieMotionHumanStanceRows.MOUNTAIN_POSE;

  /**
   * The upright alignment of a body's quiet stance, solved once per body from
   * its own joints: the ear, the shoulder joint and the hip joint on one
   * vertical line with the head level, and the whole body inclined slightly
   * forward at the ankles so the centre of mass lies a few centimetres ahead of
   * them.
   */
  export import standUpright = AutoMovieMotionHumanStanceLaws.standUpright;

  /**
   * A deliberate sideways shift of the pelvis with both feet on the ground. The
   * times to shift, to hold and optionally to return are set separately, and
   * the events are `shifted`, then `release` and `returned` when the shift
   * returns.
   */
  export import shiftStandingWeight = AutoMovieMotionHumanStanceLaws.shiftStandingWeight;

  /**
   * A palm carried from the arm's held angles onto its own thigh just above the
   * knee: the hand support of a low posture, read on the legs the action has
   * placed.
   */
  export import braceOnThigh = AutoMovieMotionHumanStanceLaws.braceOnThigh;

  /**
   * Habits: the small things people do with their hands, as laws to register in
   * the performance's `laws`.
   */
  export import Habit = AutoMovieMotionHumanStanceRows.HumanHabit;

  /**
   * Named ways of standing and things a body does by itself, as laws to
   * register in the performance's `laws`. Each fixes some parameters of `rest`
   * or `selfAction`.
   */
  export import Lexicon = AutoMovieMotionHumanStanceRows.HumanStance;

  /**
   * Whole-body postures and reactions under film names, as laws to register in
   * the performance's `laws`. Each fixes some parameters of a built-in action.
   */
  export import Pose = AutoMovieMotionHumanStanceRows.HumanPose;

  /**
   * The rest places under names of their own, both hands at one place with the
   * time held open, as laws to register in the performance's `laws`. Give the
   * two hands different places through `rest` itself.
   */
  export import RestRows = AutoMovieMotionHumanStanceRows.HumanRestRows;

  /**
   * The squatSit preset for `crouch`: a full squat with the heels up, held
   * three seconds. Spread it into the chain's `crouch` parameters.
   */
  export import SQUAT_SIT = AutoMovieMotionHumanStanceRows.SQUAT_SIT;

  /**
   * The takeCover preset for `crouch`: a crouch held two seconds. Spread it
   * into the chain's `crouch` parameters.
   */
  export import TAKE_COVER = AutoMovieMotionHumanStanceRows.TAKE_COVER;

  /**
   * The `restSide` preset for `rest`: both hands at the sides, the arms
   * hanging. Spread it into the chain's `rest` parameters beside the `hold`.
   */
  export import REST_SIDE = AutoMovieMotionHumanStanceRows.REST_SIDE;

  /**
   * The `restChinRest` preset for `rest`: both hands at the chin. Spread it
   * into the chain's `rest` parameters beside the `hold`.
   */
  export import CHIN_REST = AutoMovieMotionHumanStanceRows.CHIN_REST;

  /**
   * The `restElbowSupport` preset for `rest`: both hands at the elbow support.
   * Spread it into the chain's `rest` parameters beside the `hold`.
   */
  export import ELBOW_SUPPORT = AutoMovieMotionHumanStanceRows.ELBOW_SUPPORT;
}
