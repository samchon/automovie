import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensSample } from "./IRecoveryPhotoLensSample";

/**
 * Apply the lens to normalized camera coordinates, with skew after distortion.
 *
 * A supplied scratch sample is overwritten, including its nested fields.
 * Use OpenCV's k1, k2, p1, p2 convention.
 * https://github.com/opencv/opencv/blob/0d7b24b1762e8aab85fc750e668dede0e7625003/modules/geometry/src/calibration_base.cpp
 */
export function sampleRecoveryPhotoLens(
  x: number,
  y: number,
  lens: IRecoveryPhotoLens,
  reuse?: IRecoveryPhotoLensSample,
): IRecoveryPhotoLensSample {
  let u: number = x;
  let v: number = y;
  let brown: IRecoveryPhotoLensSample["brown"] = null;
  if (lens.distortion !== null) {
    const [k1, k2, p1, p2] = lens.distortion;
    const r2: number = x * x + y * y;
    const r4: number = r2 * r2;
    const radial: number = 1 + k1 * r2 + k2 * r4;
    const cross: number = 2 * x * y;
    const horizontal: number = r2 + 2 * x * x;
    const vertical: number = r2 + 2 * y * y;
    u = x * radial + p1 * cross + p2 * horizontal;
    v = y * radial + p1 * vertical + p2 * cross;
    if (reuse?.brown) {
      brown = reuse.brown;
      brown.r2 = r2;
      brown.r4 = r4;
      brown.radial = radial;
      brown.cross = cross;
      brown.horizontal = horizontal;
      brown.vertical = vertical;
    } else brown = { r2, r4, radial, cross, horizontal, vertical };
  }
  const k: readonly number[] = lens.matrix;
  const px: number = k[0]! * u + k[1]! * v + k[2]!;
  const py: number = k[4]! * v + k[5]!;
  if (!reuse) return { u, v, brown, pixel: [px, py] };
  reuse.pixel[0] = px;
  reuse.pixel[1] = py;
  reuse.u = u;
  reuse.v = v;
  reuse.brown = brown;
  return reuse;
}
