import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { boundRecoveryPhotoSlope } from "./boundRecoveryPhotoSlope";

/** A lens whose slope is bounded from below on a disk is injective there. */
export function isRecoveryPhotoLensRegular(
  lens: IRecoveryPhotoLens,
  radius: number,
): boolean {
  return boundRecoveryPhotoSlope(lens, radius) > 0;
}
