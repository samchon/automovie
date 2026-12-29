import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IPreparedShapePart } from "./IPreparedShapePart";

/** One copy of a model, with what a later edit of its shape needs. */
export interface IMountedModel {
  readonly built: IAutoMovieRenderModelObject;
  readonly bones: Map<string, THREE.Bone>;
  readonly skeletons: THREE.Skeleton[];
  readonly shapeParts: Map<string, IPreparedShapePart>;
  readonly drivenMaterials: ReadonlyMap<string, THREE.MeshStandardMaterial[]>;
}
