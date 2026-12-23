/**
 * The seven passes of an interlaced PNG, each its first column and row and the
 * steps to the next ones.
 *
 * @reference W3C PNG specification, third edition, section 8.1, Adam7.
 */
export const PNG_INTERLACE_PASSES: readonly (readonly [
  x: number,
  y: number,
  dx: number,
  dy: number,
])[] = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
];
