import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the point of the segment from `from` along `slide` at `length`
 * from a grip.
 *
 *   The point is the farther along it of the two where the sphere about the
 *   grip meets the segment's line, clamped to the segment; undefined when
 *   the sphere misses the line.
 *
 * @param from The segment's start, world metres.
 * @param slide The segment, world metres.
 * @param length The sphere's radius, metres.
 * @returns The reader of the sphere's centre, the grip, world metres: the
 *   point, or undefined when the sphere misses the line.
 */
export function preparePoleVaultOnLine(
  from: IAutoMovieVector3,
  slide: IAutoMovieVector3,
  length: number,
): (grip: IAutoMovieVector3) => IAutoMovieVector3 | undefined {
  const a: number = AutoMovieEngineVector3.dot(slide, slide);
  if (a <= 1e-12) return (): undefined => undefined;
  const radius: number = length * length;
  return (grip: IAutoMovieVector3): IAutoMovieVector3 | undefined => {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      from,
      grip,
    );
    const b: number = 2 * AutoMovieEngineVector3.dot(slide, offset);
    const c: number = AutoMovieEngineVector3.dot(offset, offset) - radius;
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) return undefined;
    const along: number = Math.max(
      0,
      Math.min(1, (-b + Math.sqrt(discriminant)) / (2 * a)),
    );
    return AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineVector3.scale(slide, along),
    );
  };
}
