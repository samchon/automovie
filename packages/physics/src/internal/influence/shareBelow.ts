/**
 * Read the share of a part of a solid that lies below a plane, by the trapezoid to which it projects on the normal.
 *
 * @param height Metres of its middle above the plane.
 * @param span Half of its height along the normal, metres.
 * @param major The greater one of its longest half side along the normal and the sum of the others, metres.
 * @param width Metres over which it comes in at least, 0 for a part that lies level to come in at once.
 */
export function shareBelow(height: number, span: number, major: number, width: number): number {
  if (width > 2 * span) return Math.min(1, Math.max(0, 1 / 2 - height / width));
  const minor = span - major;
  const depth = span - Math.abs(height);
  const tail = depth <= 0
    ? 0
    : depth < 2 * minor
      ? (depth / minor) * (depth / major) / 8
      : (depth - minor) / (2 * major);
  return height < 0 ? 1 - tail : tail;
}
