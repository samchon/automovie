import * as THREE from "three";

import type { ICollisionTopology } from "../collision-inspection/ICollisionTopology";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";

export interface IRigidGeometry {
  readonly localBox: THREE.Box3 | null;
  readonly topology: ICollisionTopology | null;
}
