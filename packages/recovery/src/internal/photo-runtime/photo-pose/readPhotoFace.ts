import type { Keypoint } from "@tensorflow-models/face-landmarks-detection";

import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../../../photo/runtime/structures/IPhotoFacePoint";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";

/** Face Mesh's vertex count without attention refinement. */
const FACE_MESH_VERTICES: number = 468;

/**
 * Carry Face Mesh's vertices from the crop onto the photo.
 *
 * The crop's edge coordinate e lies at the photo's edge coordinate
 * region.left + e · scaleX, whose pixel centre is one half less; rows alike.
 * Face Mesh's z has no metric meaning and is dropped.
 *
 * @param keypoints Face Mesh's vertices on the crop.
 * @param region The crop on the photo.
 * @param scaleX Photo columns per crop column.
 * @param scaleY Photo rows per crop row.
 * @returns The face at the photo's pixel centres.
 * @throws {Error} When Face Mesh returned other than its 468 vertices.
 */
export function readPhotoFace(
  keypoints: Keypoint[],
  region: IPhotoRegion,
  scaleX: number,
  scaleY: number,
): IPhotoFace {
  if (keypoints.length !== FACE_MESH_VERTICES)
    throw new Error(`Face Mesh returned ${keypoints.length} vertices instead of 468`);
  return {
    region,
    scaleX,
    scaleY,
    points: keypoints.map(
      (keypoint: Keypoint): IPhotoFacePoint => ({
        x: region.left + keypoint.x * scaleX - 0.5,
        y: region.top + keypoint.y * scaleY - 0.5,
      }),
    ),
  };
}
