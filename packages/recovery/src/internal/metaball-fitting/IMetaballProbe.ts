import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballFace } from "./IMetaballFace";

/** One area stratum with locally bounded sign constraints. */
export interface IMetaballProbe {
  face: IMetaballFace;
  inside: Point;
  outside: Point;
  thickness: number;
  alignment: number;
  weight: number;
}
