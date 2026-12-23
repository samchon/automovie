import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { ICartoonCells } from "./ICartoonCells";

/** The copy of one material that a cartoon draws with. */
export interface ICartoonLook {
  /** The copy. */
  readonly material: THREE.Material;

  /** Its uniform values. */
  readonly cells: ICartoonCells;

  /** The source's patches when the copy was made. */
  readonly patches: readonly IAutoMovieRenderMaterialShaderPatch[];

  /** The source's version that the copy last followed. */
  version: number;

  /** Release the copy. */
  dispose(): void;
}
