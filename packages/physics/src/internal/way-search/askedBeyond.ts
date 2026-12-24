import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";

/**
 * Metres that a pair has to keep beyond its gap at a share of the interval.
 *
 * They are the slack, and the largest gap that was added there. At an end no departure
 * is possible, so what the declared way keeps there is all that can be had. From there
 * on the asked length grows with the square of the time, as a departure with rate 0
 * does, and all of it is asked at the middle at the latest.
 */
export function askedBeyond(
  { props }: IWaySearch,
  { held }: IWayPair,
  share: number,
): number {
  const { interval, slack, extra } = props;
  const second: number = interval.start +
    (interval.end -
    interval.start) * share;
  const whole: number = slack +
    extra.reduce((
    most,
    { interval: { start, end }, gap },
  ) => second >= start && second <= end ? Math.max(most, gap) : most, 0);
  return Math.min(
    whole,
    held[0] + whole * (2 * share) ** 2,
    held[1] + whole * (2 * (1 - share)) ** 2,
  );
}
