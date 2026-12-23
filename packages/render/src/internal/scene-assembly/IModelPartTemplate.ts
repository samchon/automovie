import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";
import * as THREE from "three";

import type { IPreparedRenderContact } from "../skeletal-pose/IPreparedRenderContact";
import type { ISkinPoseTemplate } from "../skeletal-pose/ISkinPoseTemplate";
import type { IMorphRegionTemplate } from "./IMorphRegionTemplate";

/** One drawn part of a model, shared by every copy of the model. */
export interface IModelPartTemplate {
  readonly joints: ISkinPoseTemplate | undefined;
  readonly contact: IPreparedRenderContact | undefined;
  readonly part: IAutoMovieModelPart;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly skin: IAutoMovieMeshSkin | null;
  readonly partSkin: IAutoMovieMeshPartSkin | undefined;
  readonly dualQuaternion: boolean;

  /** Whether a drawn vertex has influences beyond the four attributes. */
  readonly skinRest: boolean;

  readonly driven: readonly Pick<
    IAutoMovieMeshMorphTarget,
    "name" | "driver"
  >[];
  readonly regions: readonly IMorphRegionTemplate[];
}
