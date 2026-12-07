import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFastenGeometry as IPrepareHumanFastenGeometryHumanFastenGeometry } from "../../fastening/prepare-human-fasten-geometry/IHumanFastenGeometry";
import {
  prepareAlignHumanHandSurface,
} from "../../hand-kinematics/prepareAlignHumanHandSurface";

/** Place the solved pad line on the authored pad line, with the entry roll. */
export function pinchWrist(
  pinch: IAutoMovieMotionHumanHand.IPinched,
  geometry: IPrepareHumanFastenGeometryHumanFastenGeometry,
  gap: IAutoMovieVector3,
  entry: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(gap);
  const carryForward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    entry.rotation,
    pinch.contact,
  );
  const forward: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(axis, carryForward)) > AutoMovieEngineFilmTolerance.REFINEMENT
      ? carryForward
      : geometry.forward;
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: pinch.axis,
    forward: pinch.contact,
  })({ normal: axis, forward });
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    geometry.index,
    gap,
    0.5,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      middle,
      AutoMovieEngineQuaternion.rotateVector(rotation, pinch.contact),
    ),
    rotation,
  };
}
