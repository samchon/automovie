import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The attitude whose `+Z` runs along a direction and whose `+Y` looks as near to another one as the
 * first allows. Both are of any length, and they do not run along each other.
 */
export function squareTo(ahead: IAutoMovieVector3, up: IAutoMovieVector3): IAutoMovieQuaternion {
  const z: IAutoMovieVector3 = unit(ahead);
  const x: IAutoMovieVector3 = unit(cross(up, z));
  const y: IAutoMovieVector3 = cross(z, x);
  // The largest of the four parts is taken from the diagonal, so nothing is divided by a small one.
  const trace: number = x.x + y.y + z.z;
  if (trace > 0) {
    const four: number = 2 * Math.sqrt(1 + trace);
    return { x: (y.z - z.y) / four, y: (z.x - x.z) / four, z: (x.y - y.x) / four, w: four / 4 };
  }
  if (x.x >= y.y && x.x >= z.z) {
    const four: number = 2 * Math.sqrt(1 + x.x - y.y - z.z);
    return { x: four / 4, y: (y.x + x.y) / four, z: (z.x + x.z) / four, w: (y.z - z.y) / four };
  }
  if (y.y >= z.z) {
    const four: number = 2 * Math.sqrt(1 + y.y - x.x - z.z);
    return { x: (y.x + x.y) / four, y: four / 4, z: (z.y + y.z) / four, w: (z.x - x.z) / four };
  }
  const four: number = 2 * Math.sqrt(1 + z.z - x.x - y.y);
  return { x: (z.x + x.z) / four, y: (z.y + y.z) / four, z: four / 4, w: (x.y - y.x) / four };
}

function cross(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function unit({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(x, y, z);
  return { x: x / length, y: y / length, z: z / length };
}
