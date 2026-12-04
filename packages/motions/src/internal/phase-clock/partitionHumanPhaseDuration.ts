/**
 * Split a measured duration into authored shares before laying out phases.
 *
 * Shares are independent and may overlap or extend beyond the duration.
 * Each resulting phase still takes its own fixed, moving or holding timing.
 */
export function partitionHumanPhaseDuration<const Shares extends readonly number[]>(
  duration: number,
  shares: Shares,
): { -readonly [Index in keyof Shares]: number } {
  return shares.map((share: number): number => duration * share) as {
    -readonly [Index in keyof Shares]: number;
  };
}
