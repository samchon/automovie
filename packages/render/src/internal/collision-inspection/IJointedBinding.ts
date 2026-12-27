import type * as THREE from "three";

import type { IJointedRecord } from "./IJointedRecord";

/** Live part references cached alongside a bound jointed-body record. */
export interface IJointedBinding {
  readonly record: IJointedRecord;
  readonly parts: readonly THREE.Object3D[];
}
