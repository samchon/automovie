import type {
  IAutoMovieSoftBounds,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

export function bounds(positions: ArrayLike<number>, work?: IAutoMovieWorkObserver): IAutoMovieSoftBounds {
  if (work) {
    work.debit("operations", 2 * positions.length);
    work.debit("traversed", positions.length * (positions instanceof Float32Array ? 4 : 8));
  }
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (let i: number = 0; i < positions.length; i += 3) {
    const x = positions[i]!, y = positions[i + 1]!, z = positions[i + 2]!;
    min.x = Math.min(min.x, x);
    min.y = Math.min(min.y, y);
    min.z = Math.min(min.z, z);
    max.x = Math.max(max.x, x);
    max.y = Math.max(max.y, y);
    max.z = Math.max(max.z, z);
  }
  return { min, max };
}
