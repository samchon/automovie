import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placementError } from "../inspection/placementError";

/** Admit a rigid frame once before placing any measured particles. */
export function softPlacement(
  path: string,
  frame: IAutoMovieRigidTransform,
  errors: IAutoMovieConstraintError[],
): ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined {
  const { rotation: q } = frame;
  const collector = new AutoMovieGeometryViolationCollector();
  collector.unitQuaternion(path + ".rotation", q, "material orientation");
  if (collector.items.length) {
    errors.push(
      placementError(path, frame, "a finite material frame with unit rotation"),
    );
    return undefined;
  }
  return AutoMovieGeometryRigidTransform.preparePoint(frame);
}
