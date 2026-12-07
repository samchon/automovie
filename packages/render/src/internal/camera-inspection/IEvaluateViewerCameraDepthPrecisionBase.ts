/**
 * The fields every depth-precision verdict of a viewer camera carries: its
 * clips as sourced and realized and its depth bits.
 */
export interface IEvaluateViewerCameraDepthPrecisionBase {
  camera: string;
  sourceNear: number;
  sourceFar: number;
  realizedNear: number;
  realizedFar: number;
  minimumDepthBits: number;
  observedDepthBits: number | null;
  projection: "standard" | "logarithmic" | "reversed" | "logarithmic-reversed";
}
