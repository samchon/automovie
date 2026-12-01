import { AutoMovieMotionHumanWorkoutLaws } from "./internal/AutoMovieMotionHumanWorkoutLaws";
import { AutoMovieMotionHumanWorkoutRows } from "./internal/AutoMovieMotionHumanWorkoutRows";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLineWalk,
  IAutoMovieMotionHumanRopeSkip,
  IAutoMovieMotionHumanRopeSkipPresentation,
  IAutoMovieMotionHumanStiltWalk,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieMotionHumanWorkoutPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Repeated exercises and stretches: a repetition clock built from `tempo` (3.3
 * s a repetition by default) and the kind tables.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `exercise`: A standing bodyweight exercise counted in repetitions: the squat,
 *   the forward lunge, high knees and the jumping jack (ACSM's Guidelines for
 *   Exercise Testing and Prescription, 11th ed.).
 * - `stretch`: A standing static stretch or yoga pose held and released: the neck
 *   side bend, the cross-body shoulder stretch, the overhead side bend, the
 *   standing quadriceps stretch holding the ankle, and the tree pose (ACSM's
 *   Guidelines, 11th ed.; the hold of 30 s, Bandy et al. 1997).
 * - `workout`: An exercise, a stretch or a pose done on a support that is not
 *   only the feet, or with the feet kept under a moving trunk: the body gets
 *   from standing into the exercise's first posture, passes through the
 *   postures of each repetition, and gets up again.
 * - `ropeSkip`: One low two-foot hop in place, designed to accompany a single
 *   rope turn.
 * - `lineWalk`: A walk along a line too narrow for a normal gait (balance beam,
 *   tightrope).
 * - `stiltWalk`: A walk on stilts.
 * - `prepareRopeSkip`: Drive a visible rope on the clock of a placed two-foot
 *   skip.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `WorkoutLoad`: The load a workout is done with: a prop the performer already
 *   holds (a barbell, a dumbbell, a kettlebell taken by `pickUp`), carried
 *   through the exercise's keys instead of being refused.
 * - `WorkoutPlace`: Where a workout's bearing bones stay: the one place the
 *   kind's pin keeps while the body works, decided once per plan from how the
 *   kind is anchored.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanWorkout} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanWorkout {
  /**
   * A standing bodyweight exercise counted in repetitions: the squat, the
   * forward lunge, high knees and the jumping jack (ACSM's Guidelines, 11th
   * edition). It is the law behind the chain's `exercise`.
   *
   * Each repetition has four numbered spans, `eccentricStart`, `bottom`,
   * `concentricStart` and `top`, so counts are exact; the tempo is 2 s down, no
   * pause and 1 s up when absent.
   */
  export import exercise = AutoMovieMotionHumanWorkoutLaws.exercise;

  /**
   * A standing static stretch or yoga pose held and released: the neck side
   * bend, the cross-body shoulder stretch, the overhead side bend, the standing
   * quadriceps stretch and the tree pose. It is the law behind the chain's
   * `stretch`.
   *
   * The pose is entered over 1.5 s, held (30 s when absent) and released over
   * 1.5 s.
   */
  export const stretch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStretch.IParams> =
    AutoMovieMotionHumanWorkoutLaws.stretch;

  /**
   * An exercise, a stretch or a pose done on a support that is not only the
   * feet, or with the feet kept under a moving trunk: the body gets from
   * standing into the exercise's first posture, passes through each
   * repetition's postures and gets up again. Every posture is a set of joint
   * angles, and the body is placed by what bears it.
   */
  export const workout: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWorkout.IParams> =
    AutoMovieMotionHumanWorkoutLaws.workout;

  /**
   * One low two-foot hop in place, to accompany one turn of a skipping rope, at
   * 1.7 hops a second by default. Register it with
   * `AutoMovieMotionHumanChain.extend({ ropeSkip })` and in the performance's
   * `laws`.
   */
  export const ropeSkip: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRopeSkip.IParams> =
    AutoMovieMotionHumanWorkoutLaws.ropeSkip;

  /**
   * A walk along a line too narrow for a normal gait, such as a balance beam or
   * a tightrope: each step puts a foot one foot's length ahead of the other on
   * the line, heel to toe, and the hips travel along the line between the
   * feet.
   */
  export const lineWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLineWalk.IParams> =
    AutoMovieMotionHumanWorkoutLaws.lineWalk;

  /**
   * A walk on stilts: each foot is strapped to its stilt's platform and carries
   * it, so the stilts' tips are the only floor contacts. The steps are short
   * and wide, the stilts lift clear of the floor, and the arms are held a
   * little out for balance; standing still is stepping in place.
   */
  export const stiltWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStiltWalk.IParams> =
    AutoMovieMotionHumanWorkoutLaws.stiltWalk;

  /**
   * Drives a visible skipping rope on the clock of a placed two-foot skip: the
   * rope starts overhead and passes under the feet while the body is in the
   * air, waiting overhead if it must so its whole passage fits the flight. Each
   * handle follows the hand that holds it.
   */
  export const prepareRopeSkip: (
    input: IAutoMovieMotionHumanRopeSkipPresentation,
  ) => ( seconds: number, ) => IAutoMovieMotionHumanRopeSkipPresentation.IFrame | undefined =
    AutoMovieMotionHumanWorkoutLaws.prepareRopeSkip;

  /**
   * The load a workout is done with: a prop the performer already holds, such
   * as a barbell, a dumbbell or a kettlebell taken with `pickUp`, carried
   * through the exercise in the hand that holds it. A bar with a second handle
   * is laid level between the hands.
   */
  export import WorkoutLoad = AutoMovieMotionHumanWorkoutRows.WorkoutLoad;

  /**
   * Where a workout's bearing bones stay while the body works, decided once per
   * plan: `stance` keeps them where the entry shows them, and `hips` where they
   * are when the first posture rests with the pelvis over its place.
   */
  export const WorkoutPlace: (
    props: IAutoMovieMotionHumanWorkoutPlace.IOfProps,
    keepFloorPins?: boolean,
  ) => IAutoMovieVector3 = AutoMovieMotionHumanWorkoutRows.WorkoutPlace;
}
