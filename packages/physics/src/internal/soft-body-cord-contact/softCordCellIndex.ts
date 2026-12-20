/** A segment's midpoint cell along one axis in the pass's fixed grid. */
export function softCordCellIndex(
  predicted: Float64Array<ArrayBufferLike>,
  cell: number,
  s: number,
  axis: number,
  origin: number,
): number {
  const at: number = s * 3 + axis;
  const start: number = predicted[at]! - origin;
  const end: number = predicted[at + 3]! - origin;
  const sum: number = start + end;
  // Halve before adding if the sum overflows. A live endpoint that has moved
  // too far to subtract the origin first uses the world midpoint instead.
  const midpoint: number =
    Math.abs(sum) <= Number.MAX_VALUE
      ? sum / 2
      : Math.abs(start) <= Number.MAX_VALUE && Math.abs(end) <= Number.MAX_VALUE
        ? start / 2 + end / 2
        : predicted[at]! / 2 + predicted[at + 3]! / 2 - origin;
  return Math.floor(midpoint / cell);
}
