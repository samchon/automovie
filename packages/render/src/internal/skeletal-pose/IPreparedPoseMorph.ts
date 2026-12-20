import type { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type * as THREE from "three";

/** One morphing mesh, its target indices and its prepared weight reader. */
export interface IPreparedPoseMorph {
  /** The morphing mesh. */
  mesh: THREE.Mesh;

  /** Each authored target's morph index on the mesh, if it has one. */
  indices: readonly (number | undefined)[];

  /** The prepared morph-target weight reader. */
  read: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights>;
}
