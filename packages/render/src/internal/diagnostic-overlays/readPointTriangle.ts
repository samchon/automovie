import type { IAutoMovieDrawnSurfacePoint } from "@automovie/interface";
import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { digestSurfaceTopology } from "../collision-inspection/digestSurfaceTopology";
import { readInspectionSurface } from "../collision-inspection/readInspectionSurface";
import type { ISurfaceOwner } from "./ISurfaceOwner";

/** Read a point's one posed triangle, or null when the frame draws none. */
export function readPointTriangle(
  scene: THREE.Scene,
  owner: ISurfaceOwner | null | undefined,
  point: IAutoMovieDrawnSurfacePoint,
): IInspectionSurface | null {
  if (owner === undefined || owner === null) return null;
  const { object, ranges, world }: ISurfaceOwner = owner;
  const drawn: IDrawnMaterialRange | undefined = ranges.find(
    ({ start, end }: IDrawnMaterialRange): boolean =>
      start <= point.corner && point.corner + 3 <= end,
  );
  if (
    drawn === undefined ||
    digestSurfaceTopology(object.geometry) !== point.topology
  )
    return null;
  return readInspectionSurface(
    scene,
    {
      object,
      path: point.path,
      ranges: [
        {
          start: point.corner,
          end: point.corner + 3,
          material: drawn.material,
        },
      ],
      corners: 3,
    },
    new THREE.Vector3(),
    true,
    world,
  );
}
