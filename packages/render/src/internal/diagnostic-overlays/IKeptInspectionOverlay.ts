import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import type { IInspectionCubeFills } from "./IInspectionCubeFills";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";

/**
 * The cubes built for one sequence of colours and stroke.
 */
export interface IKeptInspectionOverlay {
  overlay: IAutoMovieRenderInspectionOverlay;
  marks: IKeptInspectionMark[];
  fills: IInspectionCubeFills | null;
  stroke: number;
  width: number;
  height: number;
}
