import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { boundRecoveryPhotoDistortion } from "./boundRecoveryPhotoDistortion";

/** A distortion perturbation with Lipschitz bound below one preserves injectivity. */
export function isRecoveryPhotoLensRegular(
  lens: IRecoveryPhotoLens,
  radius: number,
): boolean {
  return boundRecoveryPhotoDistortion(lens, radius) < 1;
}
