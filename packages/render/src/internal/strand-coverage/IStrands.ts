import type * as THREE from "three";

import type { IStrandLook } from "./IStrandLook";

/** What one mesh of strands keeps between its pictures. */
export interface IStrands {
  /** The factor by which the mesh's own morph target widens every strand. */
  width: number;

  /** The two materials made from each material the mesh has been drawn with. */
  readonly looks: Map<THREE.Material, IStrandLook>;
}
