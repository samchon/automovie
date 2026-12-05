/**
 * One comparable leaf: a WAVE speaker label or a downmix matrix coefficient.
 * Keeping records out of the leaf type keeps them out of the comparison at
 * compile time.
 */
export type OrderedScalar = number | string;
