import type { IMeasuredCameraFrameEdge } from "./IMeasuredCameraFrameEdge";
import type { INoCameraFrameEdge } from "./INoCameraFrameEdge";
import type { IDeferredCameraFrameEdge } from "./IDeferredCameraFrameEdge";
import type { IUnsupportedCameraFrameEdge } from "./IUnsupportedCameraFrameEdge";

/*
 * Outcomes of one frame-edge surface check.
 */
/**
 * The subject's drawn surface against the sides of the frame.
 */
export type CameraFrameEdgeSurface =
  | IMeasuredCameraFrameEdge
  | INoCameraFrameEdge
  | IDeferredCameraFrameEdge
  | IUnsupportedCameraFrameEdge;
