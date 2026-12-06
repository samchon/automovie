import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Coupled ankle placement and the world frame from which the leg closes. */
export interface IHumanLegPlacement extends Pick<
  IAutoMovieMotionHumanPreparedLimb,
  "position" | "rotation"
> {
  parent: (t: number) => IAutoMovieRigidTransform;
}
