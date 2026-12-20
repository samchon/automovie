import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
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
