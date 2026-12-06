
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A prepared wrist target indexed by an elbow hint, then by the worn item's frame. */
export type WornItemBendReader = (
  bend: IAutoMovieVector3,
) => (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanArmTarget.ITarget;
