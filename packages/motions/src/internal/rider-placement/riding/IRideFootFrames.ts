import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Live foot observations for one admission. Publish only after the last plate passes. */
export interface IRideFootFrames {
  read(
    index: number,
    time: number,
    posture: IAutoMovieMotionHumanPosture,
  ): readonly IAutoMovieRigidTransform[];
  admit(): void;
}
