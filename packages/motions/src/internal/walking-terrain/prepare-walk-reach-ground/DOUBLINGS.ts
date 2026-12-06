/**
 * A cap on the doublings of the root's bracket past the first claim, a guard
 * and not a tolerance: claims that do not rise as the hips lower never enter
 * the loop (see `ground`), and 2⁸ = 256 times the first claim bounds the
 * guard's cost; a claim still over its lowering after them takes the bracket's
 * end as its lowering.
 */
export const DOUBLINGS: number = 8;
