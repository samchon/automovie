import * as THREE from "three";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import type { ICollisionTopology } from "../collision-inspection/ICollisionTopology";

export interface IRigidGeometry {
  readonly localBox: THREE.Box3 | null;
  readonly topology: ICollisionTopology | null;
}
