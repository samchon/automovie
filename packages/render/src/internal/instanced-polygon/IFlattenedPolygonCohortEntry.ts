import type * as THREE from "three";

/** Flattened bind-local geometry, material and chest metadata shared by one cohort key. */
export interface IFlattenedPolygonCohortEntry {
  /** Merged bind-local geometry carrying `automoviePart`. */
  readonly geometry: THREE.BufferGeometry;

  /** Owned material cloned for shader patching. */
  readonly material: THREE.Material;

  /** Front-to-back extent of the uncompressed chest pivot ring in metres. */
  readonly chestDepth: number;

  /** Filtered emitted bone order used to assign `automoviePart` ordinals. */
  readonly order: readonly string[];
}
