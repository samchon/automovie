import type * as THREE from "three";

import type { IRepeatBatchState } from "./IRepeatBatchState";

/** The instanced meshes that a renderer lends to one draw after another. */
export interface IRepeatPool {
  /** One for each group of a draw, in the order in which the groups are met. */
  readonly batches: THREE.InstancedMesh[];

  /** Dirty-slot upload state for each pooled batch, parallel to `batches`. */
  readonly states: IRepeatBatchState[];

  /** What a mesh holds between two draws, so that it keeps nothing of a scene. */
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material;
}
