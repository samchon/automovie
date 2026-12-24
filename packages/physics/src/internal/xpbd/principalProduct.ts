import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

export function principalProduct(diagonal: Vector, vector: Vector): Vector {
  return {
    x: diagonal.x * vector.x,
    y: diagonal.y * vector.y,
    z: diagonal.z * vector.z,
  };
}
