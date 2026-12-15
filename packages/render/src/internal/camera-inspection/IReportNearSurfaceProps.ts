import { Object3D } from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/**
 * The frame, its subjects and the limit of one near-surface check.
 */
export interface IReportNearSurfaceProps {
  /**
   * The settled sample.
   */
  sample: AutoMovieRenderInspectionCamera.IObservePlacedProps["sample"];

  /**
   * Resolved roots of the required subjects.
   */
  subjects: Object3D[];

  /**
   * The source-authored limit, if any.
   */
  authored: AutoMovieRenderInspectionCamera.INearSurfaceLimit | undefined;

  /**
   * Most near-mesh triangles to read.
   */
  triangleBudget: number;
}
