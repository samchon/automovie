import { Mesh } from "three";

import type { IDrawnMaterialRange } from "./IDrawnMaterialRange";

/**
 * A mesh the frame-edge measure examines, its drawn material ranges and the
 * slack its bounds leave.
 */
export interface IMeasureCameraFrameEdgeSurfaceSelectedItem {
  mesh: Mesh;
  ranges: IDrawnMaterialRange[];
  slack: number;
}
