import { AutoMovieMotionHumanWorkoutLaws } from "./internal/AutoMovieMotionHumanWorkoutLaws";
import { AutoMovieMotionHumanWorkoutRows } from "./internal/AutoMovieMotionHumanWorkoutRows";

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
 * - `ExerciseKey`: A keyed whole-body posture of an exercise: the body's tilt,
 *   its turn and its joints, with no place of its own.
 * - `WorkoutKind`: Companion types of {@link WorkoutKind}.
 * - `WorkoutFloor`: The exercises of the workout law done on the hands and the
 *   toes or feet: the push-up, the plank, the mountain climber, the burpee, the
 *   downward dog and the cobra.
 * - `WorkoutStanding`: The standing lifts and warm-up drills of the workout law:
 *   lifts shown without their load (deadlift, back squat, kettlebell swing,
 *   overhead press) and drills (arm circles, leg swings, butt kicks, the
 *   B-skip, the skipping rope's hops).
 * - `WorkoutHanging`: The exercises of the workout law done hanging from a bar by
 *   both hands (bars, pull-ups): the dead hang, the pull-up, the chin-up, the
 *   hanging knee raise and the swing.
 * - `SportWorkout`: Exercises, stretches, yoga poses, dance holds and turns, and
 *   a few sport acts under the names a screenplay uses, each a row of the
 *   workout law with its kind fixed, or of a shipped law.
 * - `WorkoutStance`: What the standing kinds of the workout law share: the
 *   supports of a standing body, the record of a kind whose pinned bones stay
 *   where they stand, and the stances whose angles are solved on the body so
 *   both feet reach the floor.
 * - `WorkoutLying`: The exercises of the workout law done lying, sitting on the
 *   floor or on furniture: on the back (sit-up, crunch, glute bridge, a
 *   partner's hamstring stretch), on a side (side plank), sitting on the floor
 *   (the forward fold and the hurdler's stretch) and on furniture as high as
 *   the body needs (the bench press, the rowing machine, the stationary
 *   bicycle).
 * - `WorkoutPoses`: The standing poses and single acts of the workout law:
 *   stretches and yoga poses (calf, chest, triceps, the lunge with a twist,
 *   warrior I and II, the triangle, the standing half of a sun salutation),
 *   karate's front stance and blocks, a footballer's header and traps, a
 *   dancer's turn and closed hold and a thrower's turn.
 * - `WorkoutGym`: The gym's standing movements of the workout law: free-weight
 *   exercises a programme names beside the ones the other tables hold, shown
 *   here without their load unless the author names one (`load`): the bent-over
 *   row, the curl, the overhead triceps extension, the lateral and the front
 *   raise, the shrug, the calf raise, the front and the goblet squat, the split
 *   squat, the wall sit, the Romanian deadlift, the good morning, and the power
 *   clean and the snatch as their phases.
 * - `WorkoutBodyweight`: The bodyweight movements of the workout law a gym
 *   programme names beside the ones the other tables hold.
 * - `SportGym`: The gym's remaining movements under the names a programme uses,
 *   each a row of the workout law with its kind fixed (`WorkoutGym`,
 *   `WorkoutBodyweight`, `WorkoutEquipment`).
 * - `WorkoutFeet`: The feet of a workout that stands: a foot the kind never moves
 *   is held by the leg's solve on the place it stands on at the entry, and a
 *   foot the body turns on stays on its ball, turned by the key's own turn.
 * - `WorkoutLoad`: The load a workout is done with: a prop the performer already
 *   holds (a barbell, a dumbbell, a kettlebell taken by `pickUp`), carried
 *   through the exercise's keys instead of being refused.
 * - `WorkoutSupport`: The support a prop gives a workout: a bench's top under a
 *   body that lies or sits raised, a bar between the hands of a body that
 *   hangs, a box's top under a foot.
 * - `WorkoutEquipment`: The exercises of the workout law that are done on a box
 *   or a bench the author names (`on`): the step-up, the incline push-up (the
 *   hands on the bench), the decline push-up (the feet on it) and the hip
 *   thrust (the upper back on its edge).
 * - `WorkoutPlace`: Where a workout's bearing bones stay: the one place the
 *   kind's pin keeps while the body works, decided once per plan from how the
 *   kind is anchored.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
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
  export import stretch = AutoMovieMotionHumanWorkoutLaws.stretch;

  /**
   * An exercise, a stretch or a pose done on a support that is not only the
   * feet, or with the feet kept under a moving trunk: the body gets from
   * standing into the exercise's first posture, passes through each
   * repetition's postures and gets up again. Every posture is a set of joint
   * angles, and the body is placed by what bears it.
   */
  export import workout = AutoMovieMotionHumanWorkoutLaws.workout;

  /**
   * One low two-foot hop in place, to accompany one turn of a skipping rope, at
   * 1.7 hops a second by default. Register it with
   * `AutoMovieMotionHumanChain.extend({ ropeSkip })` and in the performance's
   * `laws`.
   */
  export import ropeSkip = AutoMovieMotionHumanWorkoutLaws.ropeSkip;

  /**
   * A walk along a line too narrow for a normal gait, such as a balance beam or
   * a tightrope: each step puts a foot one foot's length ahead of the other on
   * the line, heel to toe, and the hips travel along the line between the
   * feet.
   */
  export import lineWalk = AutoMovieMotionHumanWorkoutLaws.lineWalk;

  /**
   * A walk on stilts: each foot is strapped to its stilt's platform and carries
   * it, so the stilts' tips are the only floor contacts. The steps are short
   * and wide, the stilts lift clear of the floor, and the arms are held a
   * little out for balance; standing still is stepping in place.
   */
  export import stiltWalk = AutoMovieMotionHumanWorkoutLaws.stiltWalk;

  /**
   * A keyed whole-body posture of an exercise: the body's tilt, its turn and
   * its joint angles in clinical degrees. The body has no place of its own; it
   * is placed by the bones that bear it, which stay still while the joints
   * move.
   */
  export import ExerciseKey = AutoMovieMotionHumanWorkoutRows.ExerciseKey;

  /**
   * Drives a visible skipping rope on the clock of a placed two-foot skip: the
   * rope starts overhead and passes under the feet while the body is in the
   * air, waiting overhead if it must so its whole passage fits the flight. Each
   * handle follows the hand that holds it.
   */
  export import prepareRopeSkip = AutoMovieMotionHumanWorkoutLaws.prepareRopeSkip;

  /**
   * The kinds of exercise the `workout` law performs, with their keyed postures
   * and how each is anchored.
   */
  export import WorkoutKind = AutoMovieMotionHumanWorkoutRows.WorkoutKind;

  /**
   * The `workout` exercises done on the hands and the toes or feet: the
   * push-up, the plank, the mountain climber, the burpee, the downward dog and
   * the cobra. A prone support's pitch is solved on the body so the shoulders
   * stand above the hands.
   */
  export import WorkoutFloor = AutoMovieMotionHumanWorkoutRows.WorkoutFloor;

  /**
   * The `workout` lifts shown without their load (deadlift, back squat,
   * kettlebell swing, overhead press) and warm-up drills (arm circles, leg
   * swings, butt kicks, the B-skip, skipping-rope hops). The feet stay where
   * they stand.
   */
  export import WorkoutStanding = AutoMovieMotionHumanWorkoutRows.WorkoutStanding;

  /**
   * The `workout` exercises done hanging from a bar by both hands: the dead
   * hang, the pull-up, the chin-up, the hanging knee raise and the swing. The
   * hands stay on the bar and the body moves by the arms' and the trunk's
   * joints.
   */
  export import WorkoutHanging = AutoMovieMotionHumanWorkoutRows.WorkoutHanging;

  /**
   * Exercises, stretches, yoga poses, dance holds and turns and a few sport
   * acts under the names a screenplay uses, as laws to register in the
   * performance's `laws`. Each fixes the kind of `workout` or of another
   * built-in law and leaves open the count (`reps`), a held pose's `hold`,
   * whether the body stays on its support (`stay`), a bar's place and the
   * manner.
   */
  export import SportWorkout = AutoMovieMotionHumanWorkoutRows.HumanSportWorkout;

  /**
   * What the standing kinds of `workout` share: the supports of a standing
   * body, and stances whose angles are solved on the body so both feet reach
   * the floor.
   */
  export import WorkoutStance = AutoMovieMotionHumanWorkoutRows.WorkoutStance;

  /**
   * The `workout` exercises done lying, sitting on the floor or on furniture:
   * on the back (sit-up, crunch, glute bridge, a partner's hamstring stretch),
   * on a side (side plank), sitting on the floor (forward fold, hurdler's
   * stretch) and on furniture (bench press, rowing machine, stationary
   * bicycle).
   */
  export import WorkoutLying = AutoMovieMotionHumanWorkoutRows.WorkoutLying;

  /**
   * The standing poses and single acts of `workout`: stretches and yoga poses
   * (calf, chest, triceps, warrior I and II, the triangle), karate's front
   * stance and blocks, a footballer's header and traps, a dancer's turn and
   * closed hold and a thrower's turn. Split stances are solved on the body so
   * both feet reach the floor.
   */
  export import WorkoutPoses = AutoMovieMotionHumanWorkoutRows.WorkoutPoses;

  /**
   * The gym's standing free-weight movements for `workout`, shown without a
   * load unless the author names one (`load`): the bent-over row, the curl, the
   * triceps extension, the lateral and front raises, the shrug, the calf raise,
   * the front and goblet squats, the split squat, the wall sit, the Romanian
   * deadlift, the good morning, and the power clean and snatch.
   */
  export import WorkoutGym = AutoMovieMotionHumanWorkoutRows.WorkoutGym;

  /**
   * Further bodyweight movements for `workout`: on the floor the pike push-up,
   * the superman, the bird dog, the lying leg raise, the bicycle crunch, the
   * Russian twist and the dead bug; on two bars at hip height, the dip.
   */
  export import WorkoutBodyweight = AutoMovieMotionHumanWorkoutRows.WorkoutBodyweight;

  /**
   * The gym's remaining movements under the names a programme uses, as laws to
   * register in the performance's `laws`. Each fixes a kind of `workout` and
   * leaves open the count (`reps`), the `hold`, `stay`, the support (`on`), the
   * load (`load`), a bar's place and the manner. The bear crawl and the
   * inchworm fix the crawl instead.
   */
  export import SportGym = AutoMovieMotionHumanWorkoutRows.HumanSportGym;

  /**
   * The feet of a standing workout: a foot the exercise never moves stays on
   * the place it stood at the entry, and a foot the body turns on stays on its
   * ball.
   */
  export import WorkoutFeet = AutoMovieMotionHumanWorkoutRows.WorkoutFeet;

  /**
   * The load a workout is done with: a prop the performer already holds, such
   * as a barbell, a dumbbell or a kettlebell taken with `pickUp`, carried
   * through the exercise in the hand that holds it. A bar with a second handle
   * is laid level between the hands.
   */
  export import WorkoutLoad = AutoMovieMotionHumanWorkoutRows.WorkoutLoad;

  /**
   * The support a prop gives a workout: a bench's top under a body that lies or
   * sits, a bar between the hands of a body that hangs, a box's top under a
   * foot. The prop names the place by one of its contacts, so the exercise is
   * done at the furniture's own height. The place is read once, at the start.
   */
  export import WorkoutSupport = AutoMovieMotionHumanWorkoutRows.WorkoutSupport;

  /**
   * The `workout` exercises done on a box or a bench the author names (`on`):
   * the step-up, the incline and decline push-ups and the hip thrust, each
   * solved from the support's own height.
   */
  export import WorkoutEquipment = AutoMovieMotionHumanWorkoutRows.WorkoutEquipment;

  /**
   * Where a workout's bearing bones stay while the body works, decided once per
   * plan: `stance` keeps them where the entry shows them, and `hips` where they
   * are when the first posture rests with the pelvis over its place.
   */
  export import WorkoutPlace = AutoMovieMotionHumanWorkoutRows.WorkoutPlace;
}
