import type * as THREE from "three";

import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";

/** One body of the picture: a mesh with the pieces that draw a part of it. */
export interface ICartoonUnit {
  /**
   * Its number in the id picture, from one. A mass counts below zero. The
   * fraction is a half for a flat body, a quarter for one with averaged normals,
   * whose creases are no part of its form, and zero for any other.
   */
  readonly id: number;

  /** How it is drawn. */
  readonly form: IAutoMovieRenderCartoonForm;

  /** The mesh first, then its morph regions, all visible. */
  readonly pieces: readonly THREE.Mesh[];

  /** Number of source slots across all pieces, including array materials. */
  readonly slots: number;

  /** Whether the line pass must distinguish materials on this surface. */
  readonly hasInk: boolean;
}
