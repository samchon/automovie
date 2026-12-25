/**
 * List where a cubic changes its sign between 0 and 1, in rising order.
 *
 * Between two of its turning points it goes one way, so each piece whose ends differ in sign
 * holds one root, and halving finds it.
 *
 * @param read The cubic.
 */
export function listCubicRoots(
  read: (share: number) => number,
): readonly number[] {
  const [y0, a, b, y1]: readonly number[] = [0, 1 / 3, 2 / 3, 1].map(read);
  // Its coefficients from four of its values.
  const cube: number = (9 / 2) * (y1 - 3 * b + 3 * a - y0);
  const square: number = (9 / 2) * (2 * y0 - 5 * a + 4 * b - y1);
  const rise: number = -(11 / 2) * y0 + 9 * a - (9 / 2) * b + y1;
  const bends: number[] = [];
  const inner: number = square * square - 3 * cube * rise;
  if (inner > 0) {
    const far: number = -(square + (square < 0 ? -1 : 1) * Math.sqrt(inner));
    bends.push(far / (3 * cube), rise / far);
  }
  const cuts: readonly number[] = [
    0,
    ...bends.filter((share) => share > 0 && share < 1).sort((one, other) => one - other),
    1,
  ];
  return cuts.slice(1).flatMap((end, piece) => {
    let [low, high]: [number, number] = [cuts[piece], end];
    const above: boolean = read(low) > 0;
    if (read(high) > 0 === above) return [];
    for (let turn: number = 0; turn < HALVINGS; ++turn) {
      const middle: number = (low + high) / 2;
      if (read(middle) > 0 === above) low = middle;
      else high = middle;
    }
    return [(low + high) / 2];
  });
}

/** Halvings of a share, down to its last bit. */
const HALVINGS: number = 60;
