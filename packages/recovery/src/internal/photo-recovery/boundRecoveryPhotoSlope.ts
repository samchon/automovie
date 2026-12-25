import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

/**
 * Bounds the slope of the distortion from below on a disk of normalized rays.
 * Zero leaves open whether the lens is injective there.
 */
export function boundRecoveryPhotoSlope(
  lens: IRecoveryPhotoLens,
  radius: number,
): number {
  return resolveRecoveryPhotoLensModel(lens.distortion === null ? "pinhole" : (lens.model ?? "brown")).slope(
    radius,
    lens.distortion ?? [],
  );
}
