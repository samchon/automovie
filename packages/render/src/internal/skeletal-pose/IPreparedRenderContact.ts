import type * as THREE from "three";

import type { IContactRestUpdate } from "./IContactRestUpdate";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/**
 * Bind the same source-vertex projection to each drawn instance of a part.
 *
 * Returns the rebase entry that moves the binding's rest write bases onto a
 * new rest shape without re-preparing the projection factory (#5154).
 */
export interface IPreparedRenderContact {
  (
    pieces: readonly PosedSkinnedMesh[],
    owned?: THREE.BufferGeometry[],
  ): IContactRestUpdate;
}
