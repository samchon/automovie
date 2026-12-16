import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a goal's read needs besides the goal: the limb, the bend, the middle
 * joint's stated flexion at a middle-joint goal (degrees, `ILeg.fold`), the
 * hand shape, the hold's opening (a frozen target's reading second), the
 * contact instant (when a partner's reaction delay stops), a distance back
 * along the goal's approach (a setback's or a retreat's start), and the
 * defaults' uses it records.
 */
export interface IHumanReachTrajectoryGoal {
  side: AutoMovieHumanSide;
  goal: IAutoMovieMotionHumanEffectorGoal;
  bend?: IAutoMovieMotionHumanReach.IElbow;
  fold?: number;
  /** Return the shin point and pole for a drive that resolves the knee after translation. */
  driveShin?: true;
  /** Let a requested pelvis shift place the hip before solving the knee. */
  shift?: true;
  /** Displacement from the first trace point, in the target frame's own axes. */
  trace?: (t: number) => IAutoMovieVector3;
  shape: IAutoMovieMotionHumanHand.Shape;
  opening: number;
  contact: number;
  back: number;
  uses: IAutoMovieMotionHumanDefault.IUse[];
  variations: IAutoMovieMotionHumanVariation.IUse[];
}
