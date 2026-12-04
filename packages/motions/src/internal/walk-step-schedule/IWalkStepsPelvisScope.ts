import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRunStanceStance } from "../../compose/locomotion/IRunStanceStance";
import { type IWalkStepFootStep } from "./IWalkStepFootStep";
import type { WalkPace } from "../../compose/locomotion/WalkPace";
import type { WalkPath } from "../../compose/locomotion/WalkPath";

/*
 * What a walk's feet and pelvis read and what they are.
 */

/*
 * What a walk plan schedules its feet and pelvis from.
 */
export interface IWalkStepsPelvisScope {
  /*
   * Both feet were airborne at an outgoing running cut.
   */
  doubleFlight: boolean;

  /*
   * The walk's input.
   */
  input: IAutoMovieMotionHumanWalkSteps.IInput;

  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * Each foot's entered placement, laid flat.
   */
  start: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /*
   * The walk's path on the floor.
   */
  path: WalkPath;

  /*
   * The walk's pace.
   */
  pace: WalkPace;

  /*
   * A flight gait's stance, if the gait has flight.
   */
  flight: IRunStanceStance | undefined;

  /*
   * What the walk faces; its way when absent.
   */
  facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined;

  /*
   * Whether the walk turns in place.
   */
  inPlace: boolean;

  /*
   * A flight gait's held heel rise.
   */
  raised: number;

  /*
   * The footfalls.
   */
  steps: IWalkStepFootStep[];

  /*
   * The pelvis's heading at a second.
   * Parameter t: Action seconds.
   * Returns: The heading, degrees.
   */
  yawAt: (t: number) => number;

  /*
   * The step period, seconds.
   */
  T: number;

  /*
   * The swing, seconds.
   */
  swing: number;

  /*
   * The opening turn's time, seconds.
   */
  lag: number;

  /*
   * The first toe-off, seconds.
   */
  first: number;

  /*
   * The footfalls taken in place at the end (`walkSteps`); none when absent.
   */
  extra?: number;

  /*
   * The step periods a footprint lies ahead of its heel strike.
   */
  front: number;

  /*
   * The pelvis's distance along the path at a second.
   * Parameter t: Action seconds.
   * Returns: The distance, metres.
   */
  progress: (t: number, film?: number) => number;

  /*
   * The path's heading at a distance, nearest the starting heading.
   * Parameter s: The distance, metres.
   * Returns: The heading, degrees.
   */
  along$: (s: number) => number;

  /*
   * The heading faced at a floor point, nearest the starting heading.
   * Parameter at: The floor point.
   * Returns: The heading, degrees.
   */
  faced$: (at: IAutoMovieVector3) => number;
}
