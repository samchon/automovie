import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedShapePiece } from "../scene-assembly/IPreparedShapePiece";
import type { ISkinCopies } from "./ISkinCopies";

/** The skin of one part in one copy of a model, over which a solved surface can be laid. */
export interface IDrawnSkin {
  /** The mesh at rest, with the targets that scale it. */
  readonly mesh: IAutoMovieMesh;

  /** What draws it. */
  readonly pieces: readonly IPreparedShapePiece[];

  /** Where the pieces draw each vertex, the same for all copies of the model. */
  readonly copies: () => ISkinCopies;
}
