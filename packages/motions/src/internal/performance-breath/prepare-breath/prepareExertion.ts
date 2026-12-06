import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IBout } from "./IBout";
import type { ICut } from "./ICut";
import type { IExertionRead } from "./IExertionRead";
import { RESTING_EXERTION } from "./RESTING_EXERTION";
import { areaTo } from "./areaTo";
import { exertionCuts } from "./exertionCuts";
import { prepareEnvelope } from "./prepareEnvelope";

/** Store each cut's signed area from zero and integrate only the requested remainder. */
export function prepareExertion(
  bouts: readonly IBout[],
): (t: number) => IExertionRead {
  if (bouts.length === 0) return () => RESTING_EXERTION;
  const envelope: (t: number) => number = prepareEnvelope(bouts);
  const cuts: ICut[] = exertionCuts(bouts, -Infinity, Infinity).map(
    (time: number): ICut => ({ time, value: envelope(time), area: 0 }),
  );
  function timeAt(index: number): number {
    return cuts[index]!.time;
  }
  const firstAtOrAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(cuts.length, timeAt);
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(cuts.length, timeAt);
  const zero: number = firstAtOrAfter(0);
  for (let i: number = zero + 1; i < cuts.length; ++i)
    cuts[i]!.area = areaTo(cuts[i - 1]!, cuts[i]!.time, cuts[i]!.value);
  for (let i: number = zero - 1; i >= 0; --i)
    cuts[i]!.area = areaTo(cuts[i + 1]!, cuts[i]!.time, cuts[i]!.value);

  return (t: number): IExertionRead => {
    const boundary: number = t >= 0 ? firstAfter(t) - 1 : firstAtOrAfter(t);
    const value: number = envelope(t);
    return {
      drive: value ** 3,
      driven: areaTo(cuts[boundary]!, t, value),
    };
  };
}
