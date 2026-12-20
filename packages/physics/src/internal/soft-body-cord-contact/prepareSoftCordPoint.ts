/**
 * Prepare the point of a buffer at a share along the segment that starts at a
 * particle, one coordinate.
 */
export function prepareSoftCordPoint(
  first: number,
  share: number,
): (buffer: Float64Array<ArrayBufferLike>, axis: number) => number {
  const rest: number = 1 - share;
  return (buffer: Float64Array<ArrayBufferLike>, axis: number): number =>
    buffer[first * 3 + axis] * rest + buffer[(first + 1) * 3 + axis] * share;
}
