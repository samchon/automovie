import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensSample } from "./IRecoveryPhotoLensSample";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

/**
 * Apply the lens to normalized camera coordinates, with skew after distortion.
 *
 * A supplied scratch sample is overwritten, including its nested fields.
 */
export function sampleRecoveryPhotoLens(
  x: number,
  y: number,
  lens: IRecoveryPhotoLens,
  reuse?: IRecoveryPhotoLensSample,
): IRecoveryPhotoLensSample {
  const sample: IRecoveryPhotoLensSample = reuse ??
    { u: x, v: y, pixel: [x, y] };
  const point: IRecoveryPhotoLensSample["pixel"] = sample.pixel;
  if (lens.distortion === null) {
    point[0] = x;
    point[1] = y;
  } else resolveRecoveryPhotoLensModel(lens.model ?? "brown").distort(x, y, lens.distortion, point);
  const [u, v]: Readonly<IRecoveryPhotoLensSample["pixel"]> = point;
  const k: readonly number[] = lens.matrix;
  sample.u = u;
  sample.v = v;
  point[0] = k[0]! * u + k[1]! * v + k[2]!;
  point[1] = k[4]! * v + k[5]!;
  return sample;
}
