import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/** The camera checks of an instant that stands still, complete. */
export interface ICameraReading {
  /** What the checks depend on beside the scene. */
  readonly key: readonly unknown[];
  readonly result: AutoMovieRenderInspectionCamera.IObservePlacedResult;
}
