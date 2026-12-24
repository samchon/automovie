import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import type { ISkinPoseTemplate } from "../skeletal-pose/ISkinPoseTemplate";

/** A piece of a skinned part that carries one region of its morph targets. */
export interface IMorphRegionTemplate {
  readonly joints: ISkinPoseTemplate;
  readonly geometry: THREE.BufferGeometry;
  readonly driven: readonly Pick<
    IAutoMovieMeshMorphTarget,
    "name" | "weight"
  >[];
}
