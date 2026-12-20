/** Coefficients of `u`, `w` and `v` on a pair's four vertices. */
export const garmentPairBasis: {
  readonly point: readonly (readonly [number, number, number, number])[];
  readonly edges: readonly (readonly [number, number, number, number])[];
} = {
  point: [
    [0, -1, 1, 0],
    [0, -1, 0, 1],
    [1, -1, 0, 0],
  ],
  edges: [
    [-1, 1, 0, 0],
    [0, 0, -1, 1],
    [1, 0, -1, 0],
  ],
};
