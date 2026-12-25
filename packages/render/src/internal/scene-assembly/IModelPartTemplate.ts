import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";
import * as THREE from "three";

import type { ISkinCopies } from "../skeletal-pose/ISkinCopies";
import type { ISkinPoseTemplate } from "../skeletal-pose/ISkinPoseTemplate";
import type { IMorphRegionTemplate } from "./IMorphRegionTemplate";
import type { IPartSkinBinding } from "./IPartSkinBinding";

/**
 * One drawn part of a model, shared by every copy of the model. Parts that repeat one
 * another share all but `part`.
 */
export interface IModelPartTemplate {
  readonly joints: ISkinPoseTemplate | undefined;

  /** Where the drawn geometries have each vertex, for a skin whose surface changes with the pose. */
  readonly copies: (() => ISkinCopies) | undefined;

  readonly part: IAutoMovieModelPart;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  /** The skin over the links of the rig, or null for any other part. */
  readonly skin: IAutoMovieMeshSkin | null;

  /** The skin over parts of the model, absent for any other part. */
  readonly partSkin: IPartSkinBinding["skin"] | undefined;
  readonly dualQuaternion: boolean;

  /** Whether a drawn vertex has influences beyond the four attributes. */
  readonly skinRest: boolean;

  /** Whether the weights change along the surface, or folds or strain add to its normals. */
  readonly skinSlopes: boolean;

  /** Where the slopes of the weights lie, for a part whose weights change. */
  readonly slopes: AutoMovieGeometrySkinning.ISkinSlopeLayout | undefined;

  readonly driven: readonly Pick<
    IAutoMovieMeshMorphTarget,
    "name" | "weight"
  >[];
  readonly regions: readonly IMorphRegionTemplate[];
}
