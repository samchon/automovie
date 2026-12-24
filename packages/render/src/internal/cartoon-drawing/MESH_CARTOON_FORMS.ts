import type * as THREE from "three";

import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";

/** What the makers of meshes said of how a cartoon draws them. */
export const MESH_CARTOON_FORMS: WeakMap<
  THREE.Mesh,
  IAutoMovieRenderCartoonForm
> = new WeakMap();
