import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
} from "@automovie/interface";

import { createSkinnedTubeMesh } from "./createSkinnedTubeMesh";
import { createTubeRig } from "./createTubeRig";

/**
 * Create a one-part model around {@link createSkinnedTubeMesh}, whose skin
 * binds the links of {@link createTubeRig}: `hips` at the origin and `spine` on
 * it at y = 1. `method` is written onto the skin, and left out when undefined.
 */
export function createSkinnedTubeModel(
  method?: IAutoMovieMeshSkin["method"],
): IAutoMovieModel {
  const mesh: IAutoMovieMesh = createSkinnedTubeMesh();
  if (method !== undefined) mesh.skin!.method = method;
  return {
    id: "tube",
    name: "tube",
    origin: "generated",
    skeleton: null,
    rig: createTubeRig(),
    materials: [
      {
        id: "tube-material",
        name: "tube",
        baseColor: { r: 0.7, g: 0.7, b: 0.75, a: 1, hex: null },
        metallic: 0,
        roughness: 0.6,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      },
    ],
    parts: [
      {
        id: "tube",
        name: "tube",
        geometry: { type: "mesh", mesh },
        material: "tube-material",
        attachedBone: null,
        transform: null,
      },
    ],
    asset: null,
    body: null,
  };
}
