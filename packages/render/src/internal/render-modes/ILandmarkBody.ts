import type * as THREE from "three";

/** One drawn body of a subject and its joints by their names. */
export interface ILandmarkBody {
  /** Inspection path of the body. */
  readonly path: string;

  /** Its bones, and its other named objects where no bone has the name. */
  readonly joints: ReadonlyMap<string, THREE.Object3D>;
}
