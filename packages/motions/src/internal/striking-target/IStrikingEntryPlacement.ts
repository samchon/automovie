import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The entered heading and both foot placements used by staged target planning. */
export interface IStrikingEntryPlacement {
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw">;
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle" | "rotation">
  >;
}
