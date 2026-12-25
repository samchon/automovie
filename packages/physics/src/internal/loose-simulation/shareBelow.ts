/**
 * Read which share of a triangle or a tetrahedron lies below a height.
 *
 * @param heights How far each of its corners lies above that height. They grow evenly between the corners.
 */
export function shareBelow(heights: readonly number[]): number {
  const [low, high]: readonly (readonly number[])[] = [
    heights.filter((height) => height < 0),
    heights.filter((height) => !(height < 0)),
  ];
  if (low.length === 0) return 0;
  if (high.length === 0) return 1;
  if (low.length > high.length)
    return 1 -
    shareBelow(heights.map((height) => -height));
  if (low.length === 1)
    return high.reduce((share, height) => (share * low[0]) / (low[0] - height), 1);
  const [a, b, c, d]: readonly number[] = [...low, ...high];
  const [ac, ad, bc, bd]: readonly number[] = [
    a / (a - c),
    a / (a - d),
    b / (b - c),
    b / (b - d),
  ];
  return ac * ad + bc * ad * (1 - ac) + bc * bd * (1 - ad);
}
