import type * as THREE from "three";

/** One placement of a shape in a multi-draw batch. */
export interface IBatchDraw {
  /** From the vertices of the batch to the world at rest. */
  readonly matrix: THREE.Matrix4;

  /** The corners of the shape among those of the batch. */
  readonly range: { readonly start: number; readonly count: number };

  /** Whether the placement has a colour of its own beside its material. */
  readonly tinted: boolean;
}
