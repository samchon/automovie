import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";

/** The two point numbers of each capsule: the stated pairs, or every point with the next. */
export function capsuleSegments({
  points,
  segments,
}: AutoMovieRenderCollisionSource.ICapsules): readonly (readonly [from: number, to: number])[] {
  return segments
    ? Array.from(
        { length: segments.length >> 1 },
        (_, i): readonly [number, number] => [
          segments[2 * i]!,
          segments[2 * i + 1]!,
        ],
      )
    : Array.from(
        { length: Math.max(0, Math.floor(points.length / 3) - 1) },
        (_, i): readonly [number, number] => [i, i + 1],
      );
}
