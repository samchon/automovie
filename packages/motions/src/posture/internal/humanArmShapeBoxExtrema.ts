import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Pack the vertex extrema without changing their order or arithmetic.
 */
function extrema(points: readonly IAutoMovieVector3[]): Float64Array {
  const box: Float64Array = new Float64Array([
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ]);
  for (const v of points) {
    box[0] = Math.min(box[0]!, v.x);
    box[1] = Math.min(box[1]!, v.y);
    box[2] = Math.min(box[2]!, v.z);
    box[3] = Math.max(box[3]!, v.x);
    box[4] = Math.max(box[4]!, v.y);
    box[5] = Math.max(box[5]!, v.z);
  }
  return box;
}

export { extrema as humanArmShapeBoxExtrema };
