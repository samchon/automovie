import type * as THREE from "three";

import type { IAssemblyPart } from "./IAssemblyPart";
import type { IJointedRecord } from "./IJointedRecord";

/**
 * One scene graph node recorded in DFS traversal order for zero-allocation
 * structural verification across frames.
 */
export interface IPersistentSceneNode {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
  /** Opaque or visual-only subtrees own no collected descendants. */
  readonly excluded: boolean;
  readonly name: string;
  readonly childCount: number;
  readonly children: readonly THREE.Object3D[];
  readonly assemblyRecord: readonly IAssemblyPart[] | undefined;
  readonly jointedRecord: IJointedRecord | undefined;
}
