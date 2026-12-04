import type { IAutoMovieInspectionPick } from "@automovie/interface";
import { pickInspection } from "../diagnostic-overlays/pickInspection";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/**
 * Report every drawn surface under one point of a camera's frame, nearest
 * first, so a writer finds which node, bone or material causes a penetration
 * or an occlusion.
 *
 * The ray through the point runs from the near plane to the far plane over
 * every visible mesh on the camera's layers. Each mesh is read through its
 * own `getVertexPosition` and world matrix, so morph targets and linear or
 * dual-quaternion skinning give the posed surface the frame draws, and is
 * indexed by the engine's mesh ray caster. Transparent surfaces are reported
 * with `opaque` false and the ray continues through them and through opaque
 * ones alike; a triangle its material's side culls from the camera is not
 * drawn there and not reported. Hits are ordered by view depth, then path,
 * then triangle; a ray across a shared edge reports the mesh once. A skinned
 * mesh's hit names its dominant bone, the bone whose skin weights, blended
 * across the hit triangle, are largest there. Instanced and batched meshes
 * and materials that displace vertices on the GPU are listed in `skipped`.
 *
 * Call it on the settled scene before an inspection changes its materials or
 * layers, so the answer describes the delivered surfaces.
 *
 * @param props The scene, the camera and the point.
 * @returns The point, its ordered hits and the meshes it could not read.
 */
export function pickRenderInspection(props: AutoMovieRenderInspection.IPickProps): IAutoMovieInspectionPick {
  return pickInspection(props);
}
