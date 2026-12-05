/**
 * Key coordinates with the given angle columns kept in one chart: each key's
 * angle moved by whole turns to lie within half a turn of the key before, so
 * the path between two headings is the short way round.
 */
export function unwrapped(
  coordinates: readonly (readonly number[])[],
  angles: readonly number[],
): number[][] {
  const out: number[][] = coordinates.map((x: readonly number[]): number[] => [
    ...x,
  ]);
  for (let k: number = 1; k < out.length; ++k)
    for (const c of angles)
      out[k]![c] =
        out[k]![c]! - 360 * Math.round((out[k]![c]! - out[k - 1]![c]!) / 360);
  return out;
}
