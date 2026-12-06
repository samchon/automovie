import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector as `x,y,z`.
 */
export function formatInspectionTriple(vector: IAutoMovieVector3): string {
  return `${vector.x},${vector.y},${vector.z}`;
}
