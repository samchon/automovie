import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";

/**
 * The scene, the camera whose layers choose what is drawn, and the filters.
 */
export interface ISnapshotInspectionSurfacesProps {
  /**
   * The settled scene, before inspection overlays are installed.
   */
  scene: THREE.Scene;

  /**
   * The camera the frame is drawn through.
   */
  camera: THREE.Camera;

  /**
   * Whether a mesh's posed world box can matter to the query. Omit to
   * include every eligible mesh without reading its posed bounds.
   */
  admit?: (box: THREE.Box3) => boolean;

  /**
   * Whether to leave out triangles of transparent or transmissive materials.
   */
  opaqueOnly: boolean;

  /**
   * When every budget-admitted mesh belongs to this set, return their triangle
   * count and skipped paths without materializing posed surfaces or ray trees.
   */
  skipIfAll?: ReadonlySet<THREE.Object3D>;

  /** Budgeted snapshots never stream triangles outside the admitted count. */
  query:
    | { type: "budget"; triangleBudget: number }
    | {
        type: "pick";
        /** A stale binding has no trustworthy box. Unbound batches use ordinary culling. */
        consume: (
          mesh: THREE.InstancedMesh,
          ranges: readonly IDrawnMaterialRange[],
        ) => "visited" | "unbound" | "stale";
      };
}
