/**
 * Make synthetic six-axis MPFB2 controls in the order accepted by mesh().
 *
 * Training and validation use aligned, disjoint Sobol blocks in Gray order.
 * One digital shift below the last direction bit keeps every coordinate
 * interior without changing any of the first 14 binary digits. Reserve all
 * corners and matched opposite-face pairs for boundary stress.
 *
 * @returns Fresh normalized rows, with no labels shared between partitions.
 */
export function samplePhotoControls(): {
  training: number[][];
  boundary: number[][];
  validation: number[][];
} {
  // Joe and Kuo, SIAM J. Sci. Comput. 30 (2008), 2635–2654.
  // Full binary primitive polynomials and initial odd numerators from
  // https://web.maths.unsw.edu.au/~fkuo/sobol/new-joe-kuo-6.21201
  // Dimensions 2–6. Dimension 1 uses successive inverse powers of two.
  const seeds: [number, number[]][] = [
    [3, [1]],
    [7, [1, 3]],
    [11, [1, 3, 1]],
    [13, [1, 1, 1]],
    [19, [1, 1, 3, 3]],
  ];
  const bits: number = 14;
  const scale: number = 1 << bits;
  const directions: number[][] = [
    Array.from({ length: bits }, (_, j: number): number => scale >>> (j + 1)),
  ];
  for (const [polynomial, initial] of seeds) {
    const degree: number = initial.length;
    const row: number[] = initial.map(
      (m: number, j: number): number => m << (bits - j - 1),
    );
    for (let j: number = degree; j < bits; ++j) {
      const first: number = row[j - degree]!;
      let value: number = first ^ (first >>> degree);
      for (let k: number = 1; k < degree; ++k)
        if (polynomial & (1 << (degree - k))) value ^= row[j - k]!;
      row.push(value);
    }
    directions.push(row);
  }

  // Consecutive Gray codes toggle the bit of the new index's lowest one.
  const state: number[] = new Array<number>(6).fill(0);
  let index: number = 0;
  function next(): number[] {
    if (index !== 0) {
      const bit: number = 31 - Math.clz32(index & -index);
      for (let axis: number = 0; axis < 6; ++axis)
        state[axis] = state[axis]! ^ directions[axis]![bit]!;
    }
    ++index;
    return state.map((x: number): number => (x + 0.5) / scale);
  }

  const training: number[][] = Array.from({ length: 8192 }, next);
  const validation: number[][] = Array.from({ length: 1024 }, next);
  const boundary: number[][] = [];
  for (let mask: number = 0; mask < 64; ++mask)
    boundary.push(Array.from({ length: 6 }, (_, j: number): number => (mask >>> j) & 1));
  // Five aligned blocks of 16 per axis. Only the clamped coordinate changes
  // within a pair, isolating its effect even when other factors interact.
  for (let axis: number = 0; axis < 6; ++axis)
    for (let i: number = 0; i < 80; ++i) {
      const low: number[] = next();
      const high: number[] = low.slice();
      low[axis] = 0;
      high[axis] = 1;
      boundary.push(low, high);
    }
  return { training, boundary, validation };
}
