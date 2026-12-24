/**
 * The samples a subject is to have in its audit, in millions of a whole picture
 * at most and at least. A share read from `n` samples is uncertain by about
 * `0.5 / sqrt(n)`, so ten thousand leave half a percent.
 */
export const OCCLUSION_SAMPLES: { readonly least: number; readonly most: number } = {
  least: 10_000,
  most: 1 << 24,
};
