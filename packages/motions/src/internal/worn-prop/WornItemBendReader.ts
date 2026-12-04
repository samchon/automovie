
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A prepared wrist target indexed by an elbow hint, then by the worn item?s frame. */
export type WornItemBendReader = (bend: IAutoMovieVector3) => ReadGrip;

type ReadGrip = (
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanArmTarget.ITarget;
