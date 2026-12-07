import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";

/**
 * A mesh chosen for a surface snapshot, its path, drawn ranges and corner
 * count.
 */
export interface ISnapshotInspectionSurfacesChosen {
  object: THREE.Mesh;
  path: string;
  ranges: IDrawnMaterialRange[];
  corners: number;
}
