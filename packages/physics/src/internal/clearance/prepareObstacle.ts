import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareGroundDistance } from "./prepareGroundDistance";

export function prepareObstacle(
  shape: IAutoMovieEnvironmentCollisionShape,
): AutoMovieGeometryPhysics.SegmentDistance | null {
  const { geometry, frame, id } = shape;
  if (geometry.kind === "ground") return prepareGroundDistance(geometry);
  const base: IAutoMoviePhysicalShape.IBase = {
    id,
    material: shape.material ?? "",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const solid: IAutoMoviePhysicalShape = geometry.kind === "hull"
    ? { ...base, kind: "hull", points: [...geometry.points] }
    : { ...base, ...geometry };
  return AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(solid)(
    frame,
  );
}
