import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkStepsPlanResult } from "../../compose/locomotion/IWalkStepsPlanResult";
import type { WalkLocomoteGroundHips as Hips } from "./WalkLocomoteGroundHips";
import { prepareWalkSupportHeight } from "../../compose/locomotion/prepareWalkSupportHeight";
import { walkSwing } from "../../compose/locomotion/walkSwing";

/*
 * A stepping gait's pelvis settled against its stances: every swing's flight
 * claim, scheduled descent and stance ends are constants of the step, settled
 * once in toe-off order as the walk is planned, so a read settles only its own
 * second.
 */

/*
 * What the settling reads of the walk's plan.
 */
export interface IWalkLocomoteGroundContext {
  /*
   * The plan's fixed body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The gait.
   */
  gait: IAutoMovieMotionHumanWalkGait;

  /*
   * The walk's step schedule.
   */
  steps: IWalkStepsPlanResult;

  /*
   * The pelvis path, at its support height when a walk bounds it.
   */
  root: IWalkStepsPlanResult["root"];

  /*
   * The pelvis's joint angles at a second, its stride phase and amount.
   */
  pelvis: (t: number, phase?: number, amount?: number) => Hips;

  /*
   * The body's two-link knee-floor bound.
   */
  claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number;

  /*
   * A walk's bounded support height and landing claims; none otherwise.
   */
  support: ReturnType<typeof prepareWalkSupportHeight> | undefined;

  /*
   * The swings as the schedule alone has them.
   */
  scheduled: ReturnType<typeof walkSwing>;

  /*
   * Each foot's rocker hand-overs inside its stances, seconds
   * (`walkStepFoot.rockers`); none when absent.
   */
  rockers?: Readonly<Record<AutoMovieHumanSide, readonly number[]>>;
}
