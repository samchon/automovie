import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysics } from "@automovie/engine";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import type { ISweepPlane } from "./ISweepPlane";
import { RADIANS } from "../../angle-units/RADIANS";
import { projectionScale } from "./projectionScale";

export function sweepPlane(
  direction: IAutoMovieVector3,
  fixed: ISeatedAnkleCrossShape,
  boundsOf: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>,
): ISweepPlane | undefined {
  const normal = AutoMovieEngineVector3.normalize(direction);
  if (AutoMovieEngineVector3.length(normal) <= 0) return undefined;
  const axis = AutoMovieEngineVector3.cross(normal, { x: 0, y: 1, z: 0 });
  const sine = AutoMovieEngineVector3.length(axis);
  const rotation =
    sine > Number.EPSILON
      ? AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
          Math.atan2(sine, normal.y) / RADIANS,
        )
      : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          normal.y >= 0 ? 0 : 180,
        );
  const fixedMaximum = boundsOf({
    position: {
      x: 0,
      y: AutoMovieEngineQuaternion.rotateVectorY(rotation, fixed.pose.position),
      z: 0,
    },
    rotation: AutoMovieEngineQuaternion.multiply(rotation, fixed.pose.rotation),
  }).max.y;
  return { rotation, fixedMaximum, fixedScale: projectionScale(fixed) };
}
