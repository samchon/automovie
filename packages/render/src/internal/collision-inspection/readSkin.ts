import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { dominantJoints } from "./dominantJoints";
import { prepareLazyPosedCollisionSurface } from "./prepareLazyPosedCollisionSurface";

/**
 * Read a stock skin's drawn surface under the same admission as its exact bound.
 */
export function readSkin(
  mesh: PosedSkinnedMesh,
  topology: ICollisionTopology,
  budget: ICollectCollisionPartsBudget,
  admitted: boolean,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  return prepareLazyPosedCollisionSurface(
    budget,
    topology,
    () => {
      const e: number[] = mesh.matrixWorld.elements;
      const scale: number = Math.max(
        Math.hypot(e[0]!, e[4]!, e[8]!),
        Math.hypot(e[1]!, e[5]!, e[9]!),
        Math.hypot(e[2]!, e[6]!, e[10]!),
      );
      const vertices: ReturnType<
        typeof PosedSkinnedMesh.prepareCollisionVertices
      > = PosedSkinnedMesh.prepareCollisionVertices(mesh);
      const local: (vertex: number, target: THREE.Vector3) => THREE.Vector3 =
        vertices?.read ??
        ((vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          mesh.getVertexPosition(vertex, target));
      return {
        pose: (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          local(vertex, target).applyMatrix4(mesh.matrixWorld),
        error: (vertices?.tolerance ?? mesh.tolerance()) * scale * 3,
      };
    },
    dominantJoints(mesh),
    admitted,
  );
}
