import * as THREE from "three";

/**
 * The parts of an assembly that made one rigid motion since build, and that
 * motion, column-major.
 */
export interface IAssemblyGroup {
  readonly motion: readonly number[];
  readonly parts: Set<THREE.Object3D>;
}
