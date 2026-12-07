import { MATRIX_ISSUE } from "./MATRIX_ISSUE";

/**
 * Message of each native placement field that can fail.
 */
export const NATIVE_ISSUES: Readonly<
  Record<"matrix" | "matrixWorld" | "position" | "quaternion" | "scale", string>
> = {
  matrix: MATRIX_ISSUE,
  matrixWorld: MATRIX_ISSUE,
  position: "position components must be finite",
  quaternion: "rotation must be a unit quaternion",
  scale: "scale components must be nonzero for a camera",
};
