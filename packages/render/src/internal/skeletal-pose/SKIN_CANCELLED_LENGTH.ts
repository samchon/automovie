/**
 * Longest sum of weighted unit rotations that counts as cancelled, for each influence of the
 * vertex and one more: 2^-23.
 *
 * The weights sum to one and the rotations are units. A stored number is rounded to nearest, which
 * is off by at most 2^-24 of it. GLSL leaves the direction of its own roundings open, so each
 * product and each of the `n - 1` sums is off by at most 2^-23. The shader's sum is therefore off by
 * at most `(2 n + 1) * 2^-24`, which stays below this limit by 2^-24. So the shader finds
 * every sum that cancels, and a shorter sum than its error has no direction.
 *
 * The shader and its reader on the CPU take one limit. A vertex counts at least the four
 * influences of the attributes.
 */
export const SKIN_CANCELLED_LENGTH: number = 1 / 8_388_608;
