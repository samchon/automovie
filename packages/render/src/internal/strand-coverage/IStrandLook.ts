import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IStrandCells } from "./IStrandCells";

/** The two copies of one material that draw a mesh of strands. */
export interface IStrandLook {
  /** Draws the pieces wide enough for the raster's samples, as they are. */
  readonly solid: THREE.Material;

  /** Draws the thinner pieces, widened and blended by their coverage. */
  readonly thin: THREE.Material;
  readonly cells: IStrandCells;

  /** The source's patches when the copies were made. */
  readonly patches: readonly IAutoMovieRenderMaterialShaderPatch[];

  /** The source's version when the copies were last compiled. */
  version: number;

  /** Release both copies. */
  readonly dispose: () => void;
}
