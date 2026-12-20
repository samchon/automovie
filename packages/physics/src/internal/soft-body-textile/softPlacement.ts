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
  const { position: p, rotation: q } = frame;
  const collector = new AutoMovieGeometryViolationCollector();
  collector.unitQuaternion(path + ".rotation", q, "material orientation");
  if (![p.x, p.y, p.z, q.x, q.y, q.z, q.w].every(Number.isFinite) || collector.items.length) {
    errors.push(placementError(path, frame, "a finite material frame with unit rotation"));
    return undefined;
  }
  return AutoMovieGeometryRigidTransform.preparePoint(frame);
}
