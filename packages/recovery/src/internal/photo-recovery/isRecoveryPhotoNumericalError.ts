import { isRecoveryCameraNumericalRefusal } from "../camera-constraints/isRecoveryCameraNumericalRefusal";
import { recoveryPhotoNumericalError } from "./recoveryPhotoNumericalError";

/**
 * Translate only known numerical failures into refused fits.
 *
 * Recovery-owned photo failures carry a cause token. Existing camera and
 * Core arithmetic kernels publish plain errors with domain prefixes.
 * Restrict compatibility handling to those owners and plain Error values.
 */
export function isRecoveryPhotoNumericalError(error: unknown): error is Error {
  return error instanceof Error && error.name === "Error" && (
    error.cause === recoveryPhotoNumericalError ||
    error.message.startsWith("camera-map: ") ||
    error.message.startsWith("qr-design: ") ||
    error.message.startsWith("Adjacent binary64 ") ||
    isRecoveryCameraNumericalRefusal(error)
  );
}
