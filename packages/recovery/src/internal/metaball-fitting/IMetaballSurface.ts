import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballFace } from "./IMetaballFace";

/** One registered component and its bounded nearest-triangle queries. */
export interface IMetaballSurface {
  faces: IMetaballFace[];
  shells: number;
  euler: number;
  diameter: number;
  low: number[];
  high: number[];
  area: number;
  diagnostics: string[];
  distance(point: Point): number;
  nearest(point: Point): Point;
  ray(face: IMetaballFace, direction: Point): number;
  inside(point: Point): boolean;
}
