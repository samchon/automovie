import type { IAutoMoviePlantingMeshPlan } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildPlantingObjectProps } from "../../scene/geometry/IAutoMovieRenderBuildPlantingObjectProps";

/** One level of a plant with its two uploaded meshes. */
export interface IDrawnPlantingLevel
  extends IAutoMovieRenderBuildPlantingObjectProps.ILevel {
  /** What the meshes hold. */
  plan: IAutoMoviePlantingMeshPlan;

  /** The whole wood of one plant. */
  wood: THREE.BufferGeometry;

  /** The leaves of one plant. */
  leaves: THREE.BufferGeometry;
}
