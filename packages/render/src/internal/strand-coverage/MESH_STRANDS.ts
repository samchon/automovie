import type * as THREE from "three";

import type { IStrands } from "./IStrands";

/** The meshes bound as strands. */
export const MESH_STRANDS: WeakMap<THREE.Mesh, IStrands> = new WeakMap();
