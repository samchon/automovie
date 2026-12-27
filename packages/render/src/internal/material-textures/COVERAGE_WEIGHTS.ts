/**
 * How the sample of a cutout image between four neighbouring texels weighs them: the
 * texel itself, the next in its row, the one below it and the one beside that. The sample
 * is the centre of the first of eight by eight parts of the square between them.
 */
export const COVERAGE_WEIGHTS: readonly [number, number, number, number] = [
  (15 / 16) * (15 / 16),
  (1 / 16) * (15 / 16),
  (15 / 16) * (1 / 16),
  (1 / 16) * (1 / 16),
];
