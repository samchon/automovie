import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import type { IHumanShapeFramingFramed } from "./IHumanShapeFramingFramed";

/*
 * Whether a point surely lies farther outside a shape than `bound`, by a
 * measure never more than its signed distance: its distance from the shape's
 * bounding sphere, then for a hull the greatest of its face planes'
 * distances, which is the distance itself inside and no more than it outside.
 * The face that last showed a point beyond is tried first and the scan stops
 * at the first face beyond, so the answer is the greatest's without reading
 * every face.
 */
export function humanShapeFramingBeyond(
  p: IAutoMovieVector3,
  shape: IHumanShapeFramingFramed,
  bound: number,
): boolean {
  const cx: number = p.x - shape.centre.x;
  const cy: number = p.y - shape.centre.y;
  const cz: number = p.z - shape.centre.z;
  if (Math.sqrt(cx * cx + cy * cy + cz * cz) - shape.radius > bound)
    return true;
  const faces: Float64Array | undefined = shape.faces;
  if (faces === undefined) return false;
  // The point in the hull's own frame: the inverse rotation applied to its
  // offset from the frame's origin (`AutoMovieEngineQuaternion.rotateVector`, unrolled).
  const q: IAutoMovieQuaternion = shape.inverse!;
  const vx: number = p.x - shape.origin!.x;
  const vy: number = p.y - shape.origin!.y;
  const vz: number = p.z - shape.origin!.z;
  const tx: number = 2 * (q.y * vz - q.z * vy);
  const ty: number = 2 * (q.z * vx - q.x * vz);
  const tz: number = 2 * (q.x * vy - q.y * vx);
  const x: number = vx + q.w * tx + (q.y * tz - q.z * ty);
  const y: number = vy + q.w * ty + (q.z * tx - q.x * tz);
  const z: number = vz + q.w * tz + (q.x * ty - q.y * tx);
  const lead: number = shape.lead;
  if (
    faces[lead]! * x +
      faces[lead + 1]! * y +
      faces[lead + 2]! * z -
      faces[lead + 3]! >
    bound
  )
    return true;
  for (let f: number = 0; f < faces.length; f += 4)
    if (
      f !== lead &&
      faces[f]! * x + faces[f + 1]! * y + faces[f + 2]! * z - faces[f + 3]! >
        bound
    ) {
      shape.lead = f;
      return true;
    }
  return false;
}
