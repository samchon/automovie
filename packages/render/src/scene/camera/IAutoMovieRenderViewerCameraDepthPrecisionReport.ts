/** Observable viewer capability result for one resolved production camera. */
export interface IAutoMovieRenderViewerCameraDepthPrecisionReport {
  /** Stable resolved camera identity. */
  camera: string;

  /** Authored near distance in camera-space metres. */
  sourceNear: number;

  /** Authored far distance in camera-space metres; infinity is unbounded. */
  sourceFar: number;

  /** Near distance installed on the Three camera. */
  realizedNear: number;

  /** Far distance installed on the Three camera; infinity is unbounded. */
  realizedFar: number;

  /** Authored minimum fixed-point depth bits. */
  minimumDepthBits: number;

  /** Current draw framebuffer's `DEPTH_BITS`, or null when non-numeric. */
  observedDepthBits: number | null;

  /** Depth projection mode observed from the renderer. */
  projection: "standard" | "logarithmic" | "reversed" | "logarithmic-reversed";

  /** Closed capability and parity outcome. */
  status:
    | "satisfied"
    | "invalid-source"
    | "projection-mismatch"
    | "nonstandard-projection"
    | "invalid-capability"
    | "insufficient-capability";

  /** Whether clip, projection mode, and depth bits match the declaration. */
  passed: boolean;
}
