import type {
  IAutoMovieRigSolidGround,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";

import type { IClearanceCorners } from "./IClearanceCorners";
import type { IIndexedCorners } from "./IIndexedCorners";
import type { surfaceStarts } from "./surfaceStarts";

/** A surface of triangles of a link, or the triangles of a ground that is no plane or ends below. */
export interface IClearanceSurface {
  readonly type: "surface";
  readonly solid: IAutoMovieRigSolidMesh | IAutoMovieRigSolidGround;
  readonly tree: IIndexedCorners;
  /** The corners of all its triangles. */
  readonly corners: IClearanceCorners;
  /** One corner of each part that hangs together, by {@link surfaceStarts}. It is worked out once, when it is first asked. */
  readonly starts: () => Int32Array;
  /** First occurrence of each packed vertex, shared by connectivity and full corner scans. */
  readonly firsts: () => Int32Array;
  /** Whether it bounds a volume. */
  readonly closed: boolean;
  /** Whether a point in the frame of the triangles lies in that volume. */
  readonly holds: (
    tree: Float64Array,
    x: number,
    y: number,
    z: number,
    stack?: number[],
  ) => boolean;
  /** Metres between the triangles and the surface they stand for at most. */
  readonly spread: number;
  /**
   * World height at which the triangles of a ground end. The ground itself goes on below.
   * `null` for a mesh and for a ground that ends with its triangles.
   */
  readonly floor: number | null;
}
