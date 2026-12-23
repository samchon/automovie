import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import type { IClearanceCorners } from "./IClearanceCorners";

/** A surface of triangles of a link. */
export interface IClearanceSurface {
  readonly type: "surface";
  readonly solid: IAutoMovieRigSolidMesh;
  readonly tree: Float64Array;
  /** The corners of all its triangles. */
  readonly corners: IClearanceCorners;
}
