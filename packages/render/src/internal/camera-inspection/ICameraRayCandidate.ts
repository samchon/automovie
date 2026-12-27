import type { Box3, Mesh, Object3D } from "three";

import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";
import type { IPreparedStockRayMesh } from "./IPreparedStockRayMesh";

/** One drawable on the settled camera, with whichever geometric facts it admits. */
export interface ICameraRayCandidate {
  object: Object3D;
  mesh?: Mesh;
  triangles: number;
  bounds?: Box3;
  projected?: ICameraPixelRectangle;

  /**
   * What rays read of the mesh, once a subject asked for it. Null where only
   * the mesh's own raycast reads its buffers.
   */
  stock?: IPreparedStockRayMesh | null;
}
