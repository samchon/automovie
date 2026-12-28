import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";

/** Project a point of the subject, or return `null` behind a perspective camera. */
export function projectPhotoSubject(
  camera: IPhotoSubjectView.ICamera,
  [x, y, z]: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector2Tuple | null {
  const r: readonly number[] = camera.type === "parallel"
    ? camera.rotation
    : camera.pose.rotation;
  const u: number = r[0]! * x + r[1]! * y + r[2]! * z;
  const v: number = r[3]! * x + r[4]! * y + r[5]! * z;
  if (camera.type === "parallel")
    return [camera.scale * u + camera.offset[0], camera.scale * v + camera.offset[1]];
  const { intrinsic: k, pose: { translation: t } } = camera;
  const depth: number = r[6]! * x + r[7]! * y + r[8]! * z + t[2];
  // A trial camera whose depth overflowed fails the acceptance.
  const ahead: boolean = depth > 0;
  if (!ahead) return null;
  const a: number = (u + t[0]) / depth;
  const b: number = (v + t[1]) / depth;
  return [k[0]! * a + k[1]! * b + k[2]!, k[4]! * b + k[5]!];
}
