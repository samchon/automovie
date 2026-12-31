import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ISkinnedVertexRead } from "../skeletal-pose/ISkinnedVertexRead";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPreparedSurfaceRead } from "./IPreparedSurfaceRead";
import { atPieceVertex } from "./atPieceVertex";
import { dominantJoints } from "./dominantJoints";
import { prepareLazyPosedCollisionSurface } from "./prepareLazyPosedCollisionSurface";

/**
 * Read the drawn surface of a skin and its pieces under the same admission as
 * its exact bound. The surface stands for the body, so it is incomplete where the
 * engine may blend a vertex to another place.
 *
 * @param topology The surface of the pieces joined in this order.
 */
export function readSkin(
  pieces: readonly PosedSkinnedMesh[],
  topology: ICollisionTopology,
  budget: ICollectCollisionPartsBudget,
  admitted: boolean,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  const joints: readonly ReturnType<typeof dominantJoints>[] = pieces.map(
    dominantJoints,
  );
  return prepareLazyPosedCollisionSurface(
    budget,
    topology,
    (): IPreparedSurfaceRead | null => {
      if (!pieces.every((piece: PosedSkinnedMesh): boolean => piece.decides("body"))) return null;
      const reads: readonly IPreparedSurfaceRead[] = pieces.map(preparePiece);
      return pieces.length === 1
        ? reads[0]!
        : {
            pose: (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
              atPieceVertex(
                pieces,
                vertex,
                (piece: number, local: number): THREE.Vector3 =>
                  reads[piece]!.pose(local, target),
              ),
            error: Math.max(
              ...reads.map(({ error }: IPreparedSurfaceRead): number => error),
            ),
          };
    },
    joints.every((labels): boolean => labels === undefined)
      ? undefined
      : (vertex: number): string | undefined =>
          atPieceVertex(
            pieces,
            vertex,
            (piece: number, local: number): string | undefined =>
              joints[piece]?.(local),
          ),
    admitted,
  );
}

function preparePiece(mesh: PosedSkinnedMesh): IPreparedSurfaceRead {
  const e: number[] = mesh.matrixWorld.elements;
  const scale: number = Math.max(
    AutoMovieGeometryMath.hypot(e[0]!, e[4]!, e[8]!),
    AutoMovieGeometryMath.hypot(e[1]!, e[5]!, e[9]!),
    AutoMovieGeometryMath.hypot(e[2]!, e[6]!, e[10]!),
  );
  const vertices: ISkinnedVertexRead | undefined = PosedSkinnedMesh.prepareCollisionVertices(
    mesh,
  );
  const local: (vertex: number, target: THREE.Vector3) => THREE.Vector3 =
    vertices?.read ??
    ((vertex: number, target: THREE.Vector3): THREE.Vector3 => mesh.getVertexPosition(vertex, target));
  return {
    pose: (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
      local(vertex, target).applyMatrix4(mesh.matrixWorld),
    // The rounding of the shader is no error of the body.
    error: (vertices?.tolerance ?? mesh.tolerance("body")) * scale * 3,
  };
}
