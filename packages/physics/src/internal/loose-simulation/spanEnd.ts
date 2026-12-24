import type { ILooseEnd } from "./ILooseEnd";
import { SAME } from "./SAME";
import { boundCurve } from "./boundCurve";

/**
 * Give an end that goes along a cord with those points alone between which it lies at some second of a time. So a
 * system joins it with no others.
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
  const { at, reaches } = along;
  const whole: number = reaches[reaches.length - 1].to;
  const [least, most]: readonly number[] = boundCurve(at, start, stop).map(
    (value) => Math.min(whole, Math.max(0, value)),
  );
  // Both neighbours of a length on a point count, whatever rounding makes of it.
  const wide: number = SAME * whole;
  const points: readonly number[] = [
    ...new Set(
      reaches.filter(({ from, to }) => to >= least - wide && from <= most + wide).flatMap(
        ({ a, b }) => [a, b],
      ),
    ),
  ];
  return { ...end, points, weights: points.map(() => 0) };
}
