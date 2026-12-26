import { Object3D } from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";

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

  /**
   * Optional occlusion scratch lease reused when drawing the near-surface picture.
   */
  lease?: ICameraOcclusionLease;

  /**
   * Optional already-open outline body-picture session and scratch shared across
   * the placed frame's audits.
   */
  drawnPictures?: {
    readonly pictures: IBodyPictures;
    readonly scratch: ICameraOcclusionScratch;
  };
}
