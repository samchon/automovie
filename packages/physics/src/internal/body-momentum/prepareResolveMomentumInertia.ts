import { AutoMovieGeometryPhysicalInertiaOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPosedBody } from "./IPosedBody";
import { prepareResolveMomentumPose } from "./prepareResolveMomentumPose";

const preparePhysicalInertiaTensor = AutoMovieGeometryPhysicalInertiaOperations.preparePhysicalInertiaTensor;

export function prepareResolveMomentumInertia(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (bones: IAutoMovieResolvedBones) => number[][] {
  const pose: (
    bones: IAutoMovieResolvedBones,
  ) => IPosedBody =
    prepareResolveMomentumPose(model);
  const compute: ReturnType<
    typeof preparePhysicalInertiaTensor
  > = preparePhysicalInertiaTensor(model.segments);
  return (bones: IAutoMovieResolvedBones): number[][] => {
    const posed: IPosedBody = pose(bones);
    return compute(posed.parts, posed.centre);
  };
}
