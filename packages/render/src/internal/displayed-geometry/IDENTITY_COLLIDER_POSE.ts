import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

export const IDENTITY_COLLIDER_POSE = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} satisfies IAutoMoviePreparePhysicalGeometry.ICollider["pose"];
