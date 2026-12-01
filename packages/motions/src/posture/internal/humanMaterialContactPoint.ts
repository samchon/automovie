import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IAutoMovieVector3, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { humanMaterialContactLocal } from "./humanMaterialContactLocal";

/*
 * Project an already-posed physical effector onto the face, returning its
 * signed clearance when the projected point is inside the finite outline.
 */
export function humanMaterialContactPoint(
  face: IHumanMaterialContactFace,
  worldPoint: IAutoMovieVector3,
):
  | Pick<IAutoMovieMotionHumanContactWindow.IMaterial, "point" | "clearance">
  | undefined {
  const inFace: IAutoMovieVector3 = humanMaterialContactLocal(face, worldPoint);
  let inside: boolean = false;
  for (let i: number = 0; i < face.outline.length; ++i) {
    const a: IAutoMovieVector3 = face.outline[i]!;
    const b: IAutoMovieVector3 = face.outline[(i + 1) % face.outline.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const cross: number = dx * (inFace.z - a.z) - dz * (inFace.x - a.x);
    if (
      Math.abs(cross) <= 32 * Number.EPSILON * Math.hypot(dx, dz) &&
      inFace.x >= Math.min(a.x, b.x) &&
      inFace.x <= Math.max(a.x, b.x) &&
      inFace.z >= Math.min(a.z, b.z) &&
      inFace.z <= Math.max(a.z, b.z)
    ) {
      inside = true;
      break;
    }
    if (
      a.z > inFace.z !== b.z > inFace.z &&
      inFace.x < a.x + (dx * (inFace.z - a.z)) / dz
    )
      inside = !inside;
  }
  return inside
    ? { point: { x: inFace.x, y: 0, z: inFace.z }, clearance: inFace.y }
    : undefined;
}
