/** Split a measured duration into authored shares before laying out phases. */
export function partitionHumanPhaseDuration<const Shares extends readonly number[]>(
  duration: number,
  shares: Shares,
): { -readonly [Index in keyof Shares]: number } {
  return shares.map((share: number): number => duration * share) as {
    -readonly [Index in keyof Shares]: number;
  };
}
