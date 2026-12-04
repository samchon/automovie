import type { AutoMovieHumanSide } from "@automovie/interface";

/*
 * The footstep plan of a walk: footprints, their heel-strike and toe-off times,
 * each foot's scheduled stance, and the pelvis path, all as closed functions of
 * seconds.
 *
 * Footprints lie along the path from the feet's midpoint through the `via`
 * points to the destination, at least two steps whenever there is a way to go.
 * Each lies where the pelvis is `front` step periods after its heel strike, so
 * the footprints are one even step, at most `longest`, apart in full stride and
 * closer while the pelvis gathers and sheds its speed, and no landing is
 * further ahead of the pelvis than in full stride. Each is turned to the path's
 * heading averaged over one step so a corner is taken over a step, alternately
 * half a step width to either side (the gait's `width`, else `WIDTH`; a run
 * passes its swing share, mid-swing lift and vertical oscillation), the foot
 * behind stepping first and the last two ending at the body's rest separation,
 * facing `face` when given: the two footfalls before the closing pair turn a
 * third and two thirds of the way, a stepping turn, and the closing pair faces
 * the arrival; a run, whose long strides would land a turned footprint across
 * the body's midline, lands along its way and takes the turn at the arrival
 * in place, as a larger turn is taken (`walkStepsFootprints`). A walk setting
 * off away from the way it faces turns about over its first footfalls, each
 * foot turning no more per swing than in a standing turn and stepping round
 * the other foot (`walkHeading.around`), and a footprint leans its leg no
 * further than the ankle holds (`walkHeading`). The pelvis's heading follows the footprints (`WalkTurn`): at
 * each heel strike it faces midway between the two feet it stands on, so no
 * foot needs more hip rotation than the hip's range. `WalkPace` owns the
 * timing: each step's heel strike comes one step period after the previous; its
 * toe-off one swing (0.8 step periods, 40 % of a stride) before its heel
 * strike; the first toe-off comes after the gait's initiation. `walkFoot` owns
 * the rockers of each stance, toes-down by up to 55° at toe-off.
 *
 * With `facing` (`IAutoMovieMotionHumanWalkFacing.IFacing`), the footprints and the pelvis face it
 * while the footprints still lie along the path: a walk backward, aside or
 * round a target, the side offset taken across the facing.
 *
 * The plan's root is the unconstrained pelvis path; `walkReach` then makes
 * every foot goal reachable on the actual pelvis.
 */

/*
 * One footfall (walkStepFoot.IStep).
 */

/*
 * The chosen opening foot and any setup turn before forward travel.
 */
export interface IWalkStepsOpening {
  /*
   * The foot that takes the first step.
   */
  lead: AutoMovieHumanSide;

  /*
   * Number of opening steps taken before forward travel.
   */
  turning: number;

  /*
   * When the opening turn ends, on the stepping clock.
   */
  end: number;
}
