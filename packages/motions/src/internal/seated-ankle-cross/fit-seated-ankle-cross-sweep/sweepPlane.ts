import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysics,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { RADIANS } from "../../angle-units/RADIANS";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import type { ISweepPlane } from "./ISweepPlane";
import { projectionScale } from "./projectionScale";

export function sweepPlane(
  direction: IAutoMovieVector3,
  fixed: ISeatedAnkleCrossShape,
  boundsOf: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBounds>,
): ISweepPlane | undefined {
  const normal = AutoMovieCoreVector3.normalize(direction);
  if (AutoMovieCoreVector3.length(normal) <= 0) return undefined;
  const axis = AutoMovieCoreVector3.cross(normal, { x: 0, y: 1, z: 0 });
  const sine = AutoMovieCoreVector3.length(axis);
  const rotation =
    sine > Number.EPSILON
      ? AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
          Math.atan2(sine, normal.y) / RADIANS,
        )
      : AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          normal.y >= 0 ? 0 : 180,
        );
  const fixedMaximum = boundsOf({
    position: {
      x: 0,
      y: AutoMovieCoreQuaternion.rotateVectorY(rotation, fixed.pose.position),
      z: 0,
    },
    rotation: AutoMovieCoreQuaternion.multiply(rotation, fixed.pose.rotation),
  }).max.y;
  return { rotation, fixedMaximum, fixedScale: projectionScale(fixed) };
}
