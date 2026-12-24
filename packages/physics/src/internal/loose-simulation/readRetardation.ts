/**
 * Read how much of the old strain counts against the present one in matter whose stress runs
 * ahead of its strain.
 *
 * The stress of `e + t e'` with the rate as a difference over the step is that of
 * `(e - s e_old) (1 + t / h)`, and `s` is what is given here. The give of the matter shrinks by
 * the share `1 - s`. A strain that cannot change has no rate.
 *
 * @param retardation The time `t`, seconds.
 * @param length The time `h` that turns a change into a rate, seconds.
 */
export function readRetardation(
  retardation: number | undefined,
  length: number,
): number {
  return retardation ? retardation / (length + retardation) : 0;
}
