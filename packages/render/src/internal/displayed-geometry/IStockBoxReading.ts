import * as THREE from "three";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import type { IRigidGeometry } from "./IRigidGeometry";

export interface IStockBoxReading {
  readonly positions: THREE.BufferAttribute;
  readonly positionValues: Float32Array;
  readonly indexValues: Uint16Array;
  readonly localBox: THREE.Box3 | null;
  geometry?: IRigidGeometry;
}
