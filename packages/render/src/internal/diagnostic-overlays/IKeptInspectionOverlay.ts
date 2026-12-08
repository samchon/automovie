import type { IAutoMovieRenderInspectionOverlay } from "../../scene/IAutoMovieRenderInspectionOverlay";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";

/**
 * The cubes built for one sequence of colours and stroke.
 */
export interface IKeptInspectionOverlay {
  overlay: IAutoMovieRenderInspectionOverlay;
  marks: IKeptInspectionMark[];
  stroke: number;
  width: number;
  height: number;
}
