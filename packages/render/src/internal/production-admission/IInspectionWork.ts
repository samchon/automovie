import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICameraInspectionWork } from "../camera-inspection/ICameraInspectionWork";

/** A unit of any check that shares the frame of the interactive viewer. */
export type IInspectionWork =
  | AutoMovieRenderInspection.IPlacedSceneCollisionWork
  | ICameraInspectionWork;
