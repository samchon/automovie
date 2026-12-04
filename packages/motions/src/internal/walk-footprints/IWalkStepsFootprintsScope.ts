import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
} from "@automovie/interface";

import type { IWalkStrideFlight } from "../walk-step-schedule/IWalkStrideFlight";
import type { WalkPath } from "../../compose/locomotion/WalkPath";

/*
 * What a walk's footprints read and what they are.
 */

/*
 * What a walk plan lays its footprints from.
 */
export interface IWalkStepsFootprintsScope {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The body's measure.
   */
  m: IAutoMovieMotionHumanBody["measure"];

  /*
   * The walk's path on the floor.
   */
  path: WalkPath;

  /*
   * What the walk faces; its way when absent.
   */
  facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined;

  /*
   * Whether the walk turns in place.
   */
  inPlace: boolean;

  /*
   * The foot entered in the air while the other stands, if any.
   */
  airborne: AutoMovieHumanSide | undefined;

  /*
   * Both feet were airborne at an outgoing running cut.
   */
  doubleFlight: boolean;

  /*
   * The outgoing flight's first ground plant when its exact frame is
   * available.
   */
  landing: IWalkStrideFlight["landing"];

  /*
   * The entered heading, degrees.
   */
  yaw0: number;

  /*
   * The foot that takes the first step.
   */
  lead: AutoMovieHumanSide;

  /*
   * The footfalls before the closing one.
   */
  n: number;

  /*
   * The opening steps taken before forward travel.
   */
  turning: number;

  /*
   * The footfalls added in place at the arrival.
   */
  extra: number;

  /*
   * The first toe-off, seconds.
   */
  first: number;

  /*
   * The swing, seconds.
   */
  swing: number;

  /*
   * The step period, seconds.
   */
  T: number;

  /*
   * Half the gait's step width, metres.
   */
  half: number;

  /*
   * Each hip's lateral offset from the midline at rest, metres.
   */
  hipWidth: Record<AutoMovieHumanSide, number>;

  /*
   * A foot's rest separation from the midline.
   * Parameter side: The foot.
   * Returns: The separation, metres.
   */
  rest: (side: AutoMovieHumanSide) => number;

  /*
   * A footfall's distance along the path.
   * Parameter j: The footfall, from 1.
   * Returns: The distance, metres.
   */
  place: (j: number) => number;

  /*
   * The pelvis's distance along the path at a second.
   * Parameter t: Action seconds.
   * Returns: The distance, metres.
   */
  progress: (t: number) => number;

  /*
   * The path's heading at a distance, nearest the starting heading.
   * Parameter s: The distance, metres.
   * Returns: The heading, degrees.
   */
  along$: (s: number) => number;

  /*
   * A footfall's asked heading.
   * Parameter j: The footfall, from 1.
   * Returns: The heading, degrees.
   */
  towardAt: (j: number) => number;

  /*
   * Each foot as the walk enters, flat on the floor.
   */
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}
