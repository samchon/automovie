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
   * Depth of the nearest required subject in front of the camera, metres, or
   * undefined when none was measured there.
   */
  subjectDepth: number | undefined;

  /**
   * The source-authored limit.
   */
  limit: AutoMovieRenderInspectionCamera.INearSurfaceLimit;

  /**
   * Most near-mesh triangles to read.
   */
  triangleBudget: number;
}
