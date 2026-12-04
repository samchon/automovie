/**
 * Read the reference stance duration in seconds for the foot rockers.
 *
 * A stance with both events uses the interval from strike to toe-off. A
 * raised gait closes with its heel-first landing duration. Other one-sided
 * stances use the cruising duration.
 */
export function walkFootStanceSpan(
  strike: number,
  toeOff: number,
  typical: number,
  raised: number,
  landing: number,
): number {
  const struck: boolean = strike > -Infinity;
  const leaves: boolean = toeOff < Infinity;
  if (struck && leaves) return toeOff - strike;
  return raised > 0 && struck ? landing : typical;
}
