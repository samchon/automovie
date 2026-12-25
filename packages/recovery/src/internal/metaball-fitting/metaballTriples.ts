import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

/** Unpack an indexed mesh buffer with one explicit unit conversion. */
export function metaballTriples(
  buffer: ArrayLike<number>,
  scale: number,
): Point[] {
  if (buffer.length % 3 !== 0) throw new RangeError("Incomplete mesh triple.");
  const result: Point[] = [];
  for (let i: number = 0; i < buffer.length; i += 3)
    result.push([buffer[i]! * scale, buffer[i + 1]! * scale, buffer[i + 2]! * scale]);
  return result;
}
