/**
 * Signed distance component between two weighted places. Each side sums to
 * one in magnitude, so form differences before multiplying by the shares.
 * The first weight on each side is the complement of the remaining ones.
 */
export function contactOffset(
  places: Float64Array,
  points: readonly number[],
  shares: readonly number[],
  own: number,
  axis: number,
  nodes?: Int32Array,
): number {
  const first = points[0]!, second = points[own]!;
  const a = places[3 * (nodes ? nodes[first]! : first) + axis]!;
  const b = places[3 * (nodes ? nodes[second]! : second) + axis]!;
  let offset = a - b;
  for (let i = 1; i < points.length; ++i) {
    if (i === own) continue;
    const point = points[i]!;
    const at = 3 * (nodes ? nodes[point]! : point) + axis;
    offset += shares[i]! * (places[at]! - (i < own ? a : b));
  }
  return offset;
}
