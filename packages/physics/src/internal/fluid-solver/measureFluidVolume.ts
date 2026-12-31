/**
 * Sum the cubic metres that the cells hold, in the order of the cells.
 *
 * @param depth Metres of fluid in each cell.
 * @param area Square metres of one cell.
 */
export function measureFluidVolume(
  depth: ArrayLike<number>,
  area: number,
): number {
  let volume: number = 0;
  for (let cell: number = 0; cell < depth.length; ++cell)
    volume += depth[cell]! * area;
  return volume;
}
