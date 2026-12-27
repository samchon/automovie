import type { ILooseEnd } from "./ILooseEnd";
import { SAME } from "./SAME";
import { boundCurve } from "./boundCurve";

/**
 * Give an end that goes along a cord with those points alone between which it lies at some second of a time. So a
 * system joins it with no others. Where it has axes, the next pieces on both sides tell them too.
 */
export function spanEnd(
  end: ILooseEnd,
  start: number,
  stop: number,
): ILooseEnd {
  const { along, made } = end;
  if (made)
    return {
      ...end,
      made: {
        ...made,
        members: made.members.map((member) => ({
          ...member,
          end: spanEnd(member.end, start, stop),
        })),
      },
    };
  if (!along) return end;
  const { at, reaches, axes } = along;
  const whole: number = reaches[reaches.length - 1].to;
  const [least, most]: readonly number[] = boundCurve(at, start, stop).map(
    (value) => Math.min(whole, Math.max(0, value)),
  );
  // Both neighbours of a length on a point count, whatever rounding makes of it.
  const wide: number = SAME * whole;
  const meets: readonly boolean[] = reaches.map(
    ({ from, to }) => to >= least - wide && from <= most + wide,
  );
  const points: readonly number[] = [
    ...new Set(
      reaches.filter((_, k) => meets[k] ||
        (axes && (meets[(k + 1) % meets.length] || meets[(k + meets.length - 1) % meets.length]))).flatMap(
        ({ a, b }) => [a, b],
      ),
    ),
  ];
  return { ...end, points, weights: points.map(() => 0) };
}
