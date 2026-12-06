import type { IAutoMovieVector3 } from "@automovie/interface";

export function sameVector(
  a: IAutoMovieVector3 | undefined,
  b: IAutoMovieVector3 | undefined,
): boolean {
  return (
    a === b ||
    (a !== undefined &&
      b !== undefined &&
      a.x === b.x &&
      a.y === b.y &&
      a.z === b.z)
  );
}
