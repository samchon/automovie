/**
 * Choose the barrier stiffness that best opposes the other forces at the
 * starting pose, and its upper limit.
 *
 * IPC Toolkit e1b30134a6 (MIT), `barrier/adaptive_stiffness.cpp`,
 * `initial_barrier_stiffness`, with its scale of 1e11 and limit of one
 * hundred times the least stiffness.
 */
export function stiffenGarmentBarrier(props: {
  positions: ArrayLike<number>;
  masses: readonly number[];
  activation: number;
  offset: number;
  /** Gradient of every other energy over the free coordinates. */
  elastic: ArrayLike<number>;
  /** Gradient of the barrier at unit stiffness over the same coordinates. */
  contact: ArrayLike<number>;
}): { value: number; limit: number } {
  const { positions, masses, activation, offset, elastic, contact } = props;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, positions[i]!);
    high[i % 3] = Math.max(high[i % 3]!, positions[i]!);
  }
  const span: number = Math.hypot(
    high[0]! - low[0]!,
    high[1]! - low[1]!,
    high[2]! - low[2]!,
  );
  const m: number = 2 * offset * activation + activation * activation;
  let square: number = (1e-8 * span + offset) ** 2;
  if (square - offset * offset >= m)
    square = offset * activation + activation * activation / 2;
  const d: number = square - offset * offset;
  const t: number = d - m;
  const curvature: number = -2 * Math.log(d / m) - 4 * t / d + (t / d) ** 2;
  const mean: number = masses.reduce((a, b) => a + b, 0) / masses.length;
  const least: number = 1e11 * mean / (4 * square * curvature);
  const limit: number = 100 * least;
  let product: number = 0;
  let norm: number = 0;
  for (let i: number = 0; i < contact.length; ++i) {
    product -= contact[i]! * elastic[i]!;
    norm += contact[i]! ** 2;
  }
  return {
    value: Math.min(limit, Math.max(least, norm > 0 ? product / norm : 1)),
    limit,
  };
}
