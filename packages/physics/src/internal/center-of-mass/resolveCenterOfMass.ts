import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieSkeleton,
} from "@automovie/interface";
const prepareResolvePose = SharedKinematics.prepareResolvePose;
import { massModelFromRest } from "./massModelFromRest";

export function resolveCenterOfMass(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
): IAutoMovieResolveCenterOfMass.IModel {
  return massModelFromRest(
    profile,
    prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    }),
  );
}
