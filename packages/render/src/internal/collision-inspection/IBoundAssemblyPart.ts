import * as THREE from "three";

import type { IAssemblyPart } from "./IAssemblyPart";

export interface IBoundAssemblyPart {
  readonly entry: IAssemblyPart;
  readonly part: THREE.Object3D;
  readonly inverseBuilt: THREE.Matrix4;
}
