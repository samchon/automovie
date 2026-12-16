import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResult,
} from "@automovie/interface";

/** Commands timed around one implement impact before the parts are fitted. */
export interface IImplementHitPlan {
  phases: IAutoMovieMotionHumanPhases<string>;
  lead: AutoMovieHumanSide;
  turns: IAutoMovieResult<readonly Omit<IAutoMovieMotionHumanTrunk.ITurn<string>, "phases">[], IAutoMovieMotionError, null>;
  reach: Omit<IAutoMovieMotionHumanReach.IStrike<string>, "phases">;
  grip: Omit<IAutoMovieMotionHumanGrip.IOn<string>, "phases">;
  ball: Omit<IAutoMovieMotionHumanCustody.IStrike<string>, "phases"> & { time: "impact" };
}
