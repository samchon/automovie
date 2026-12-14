import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballFace } from "./IMetaballFace";

/** One registered component and its bounded nearest-triangle queries. */
export interface IMetaballSurface {
  faces: IMetaballFace[];
  shells: number;
  euler: number;
  diameter: number;
  area: number;
  center: Point;
  diagnostics: string[];
  distance(point: Point): number;
  ray(face: IMetaballFace, direction: Point): number;
  inside(point: Point): boolean;
}
