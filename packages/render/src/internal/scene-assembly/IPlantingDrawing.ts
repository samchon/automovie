import type { IAutoMovieRenderBuildPlantingObjectProps } from "../../scene/geometry/IAutoMovieRenderBuildPlantingObjectProps";
import type { IDrawnPlantingLevel } from "./IDrawnPlantingLevel";

/** What was drawn before an edit. */
export interface IPlantingDrawing {
  props: IAutoMovieRenderBuildPlantingObjectProps;
  levels: readonly IDrawnPlantingLevel[];
}
