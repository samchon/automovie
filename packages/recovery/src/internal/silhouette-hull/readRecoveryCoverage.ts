import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryHullView } from "../contracts";

/**
 * The coverage a view shows at a point, read between the centers of its pixels,
 * or null when the point lies behind the camera or outside the picture.
 */
export function readRecoveryCoverage(
  view: IAutoMovieRecoveryHullView,
  point: Readonly<AutoMovieVector3Tuple>,
): number | null {
  const { projection: p, width, height, coverage }: IAutoMovieRecoveryHullView =
    view;
  const [x, y, z]: Readonly<AutoMovieVector3Tuple> = point;
  const w: number = p[8]! * x + p[9]! * y + p[10]! * z + p[11]!;
  if (w <= 0) return null;
  const u: number = (p[0]! * x + p[1]! * y + p[2]! * z + p[3]!) / w;
  const v: number = (p[4]! * x + p[5]! * y + p[6]! * z + p[7]!) / w;
  if (!(u >= 0 && u <= width && v >= 0 && v <= height)) return null;
  const column: number = Math.min(Math.max(u - 0.5, 0), width - 1);
  const row: number = Math.min(Math.max(v - 0.5, 0), height - 1);
  const left: number = Math.floor(column);
  const top: number = Math.floor(row);
  const right: number = Math.min(left + 1, width - 1);
  const bottom: number = Math.min(top + 1, height - 1);
  const across: number = column - left;
  const down: number = row - top;
  return (
    (1 - down) *
      ((1 - across) * coverage[top * width + left]! +
        across * coverage[top * width + right]!) +
    down *
      ((1 - across) * coverage[bottom * width + left]! +
        across * coverage[bottom * width + right]!)
  );
}
