import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unpack an indexed mesh buffer with one explicit unit conversion. */
export function metaballTriples(
  buffer: ArrayLike<number>,
  scale: number,
): AutoMovieVector3Tuple[] {
  if (buffer.length % 3 !== 0) throw new RangeError("Incomplete mesh triple.");
  const result: AutoMovieVector3Tuple[] = [];
  for (let i: number = 0; i < buffer.length; i += 3)
    result.push([buffer[i]! * scale, buffer[i + 1]! * scale, buffer[i + 2]! * scale]);
  return result;
}
