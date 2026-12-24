import type { AutoMovieTextureBinding } from "@automovie/interface";
import type * as THREE from "three";

import type { IMaterialInputContext } from "./IMaterialInputContext";

/** What one field of a declared material does to the drawn one. */
export interface IMaterialInput<Value> {
  /** The textures the field binds, absent ones included. */
  readonly textures?: (
    value: NonNullable<Value>,
  ) => readonly (AutoMovieTextureBinding | null | undefined)[];

  /**
   * Write the field. It is called for a field that is stated only, so an input
   * nobody states keeps the default of three.js and switches nothing on.
   */
  readonly write?: (
    target: THREE.MeshPhysicalMaterial,
    value: NonNullable<Value>,
    context: IMaterialInputContext,
  ) => void;
}
