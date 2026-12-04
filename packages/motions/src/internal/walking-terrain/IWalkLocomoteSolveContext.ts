import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { type IWalkLocomoteGroundContext } from "../../internal/walking-terrain/IWalkLocomoteGroundContext";
import { type IWalkLocomoteGroundGround } from "../../internal/walking-terrain/IWalkLocomoteGroundGround";
import type { IWalkStepsPlanResult } from "../../internal/walk-step-schedule/IWalkStepsPlanResult";
import { walkSwing } from "../walk-foot-contacts/walkSwing";

/*
 * A stepping gait's legs at a second: the pelvis settled against the stances
 * and each swinging foot reached inside its leg's ranges under it, the running
 * swings holding the reach of the stance they leave and the backward walking
 * swings their thigh's flexion at toe-off, settled once per swing as the walk
 * is planned.
 */

/*
 * What the legs read of the walk's plan.
 */
export interface IWalkLocomoteSolveContext {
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
   * The pelvis's joint angles at a second, its stride phase and amount.
   */
  pelvis: IWalkLocomoteGroundContext["pelvis"];

  /*
   * The pelvis settled against the stances.
   */
  ground: IWalkLocomoteGroundGround;

  /*
   * The swings joining their settled stance ends.
   */
  reached: ReturnType<typeof walkSwing>;
}
