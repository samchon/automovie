import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
  distance(point: AutoMovieVector3Tuple): number;
  nearest(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  ray(face: IMetaballFace, direction: AutoMovieVector3Tuple): number;
  inside(point: AutoMovieVector3Tuple): boolean;
}
