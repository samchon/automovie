import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IAutoMovieSubjectBox } from "@automovie/interface";

/**
 * The lowest `min` or the highest `max` corner of a set of boxes.
 */
export function corner(
  boxes: readonly IAutoMovieSubjectBox[],
  side: "min" | "max",
): IAutoMovieVector3 {
  const pick: (values: number[]) => number =
    side === "min"
      ? (values: number[]): number => Math.min(...values)
      : (values: number[]): number => Math.max(...values);
  return {
    x: pick(
      boxes.map(
        (box: { min: IAutoMovieVector3; max: IAutoMovieVector3 }): number =>
          box[side].x,
      ),
    ),
    y: pick(
      boxes.map(
        (box: { min: IAutoMovieVector3; max: IAutoMovieVector3 }): number =>
          box[side].y,
      ),
    ),
    z: pick(
      boxes.map(
        (box: { min: IAutoMovieVector3; max: IAutoMovieVector3 }): number =>
          box[side].z,
      ),
    ),
  };
}
